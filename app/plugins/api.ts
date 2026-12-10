import type { $Fetch, NitroFetchRequest } from "nitropack";

type ApiFetch = $Fetch<unknown, NitroFetchRequest>;

/** `ok`: new token stored. `invalid`: no usable refresh cookie (logged out). `network`: API unreachable, nothing known. */
export type RefreshResult = "ok" | "invalid" | "network";

type AuthBroadcast = { type: "token"; token: TokenResponse } | { type: "logout" };

const REFRESH_LOCK = "ruehrstaat-auth-refresh";
const AUTH_CHANNEL = "ruehrstaat-auth";
/** Refresh this long before the access token expires. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * Sign-in and session-lifecycle endpoints (register, login and its TOTP, passkey and Discord steps,
 * refresh, logout) work without an access token and must never trigger a refresh. Other auth/
 * routes (devices, quick and passive login approval) are normal Bearer calls.
 */
function isAuthEndpoint(request: unknown): boolean {
  return typeof request === "string" && /^\/?auth\/(register|login(\/.*)?|refresh|logout(\/all)?)$/.test(request);
}

/**
 * API client for the hardened Ruehrstaat API.
 *
 * - Every call sends cookies (`credentials: "include"`): session-bound endpoints need the
 *   HttpOnly refresh cookie next to the Bearer access token.
 * - The access token lives only in memory (auth store) and is refreshed shortly before it
 *   expires, and once more when a call comes back 401.
 * - Refreshes are single-flight within a tab and serialized across tabs (Web Locks): the API
 *   rotates the refresh token on every use and revokes *all* sessions when an old one is
 *   replayed, so two tabs racing would log the user out everywhere. New tokens and logouts
 *   are shared with the other tabs over a BroadcastChannel.
 */
export default defineNuxtPlugin({
  name: "api",
  setup(nuxtApp) {
    const config = useRuntimeConfig();
    const baseURL = config.public.API_BASE_URL as string | undefined;
    // Without it every request goes to the frontend itself and gets the SPA HTML back,
    // which shows up as nonsense data instead of an error.
    if (!baseURL) throw new Error("API_BASE_URL is not set: build or start the app with API_BASE_URL=<api origin>/v1/.");
    const auth = useAuthStore();
    const persistent = usePersistentStore();
    const volatile = useVolatileStore();

    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(AUTH_CHANNEL) : null;
    const broadcast = (message: AuthBroadcast) => channel?.postMessage(message);

    const tokenIsFresh = () => auth.token !== null && auth.expiresAt !== null && auth.expiresAt - Date.now() > EXPIRY_MARGIN_MS;

    /** Store a token obtained by this tab (login, refresh) and hand it to the other tabs. */
    function publishToken(token: TokenResponse) {
      auth.setToken(token);
      persistent.setMightHaveSession(true);
      broadcast({ type: "token", token });
    }

    const bare = $fetch.create({ baseURL, credentials: "include", retry: 0 });

    async function refreshNow(): Promise<RefreshResult> {
      try {
        publishToken(await bare<TokenResponse>("auth/refresh", { method: "POST" }));
        return "ok";
      } catch (error) {
        if (isNetworkError(error)) return "network";
        persistent.setMightHaveSession(false);
        return "invalid";
      }
    }

    let refreshing: Promise<RefreshResult> | null = null;

    function refreshSession(): Promise<RefreshResult> {
      if (refreshing) return refreshing;
      const expiresBefore = auth.expiresAt;
      const run = async (): Promise<RefreshResult> => {
        // Another tab may have refreshed while we waited for the lock; its token was broadcast to us.
        if (auth.expiresAt !== expiresBefore && tokenIsFresh()) return "ok";
        return refreshNow();
      };
      const locked = typeof navigator !== "undefined" && navigator.locks ? navigator.locks.request(REFRESH_LOCK, run) : run();
      refreshing = locked.finally(() => {
        refreshing = null;
      });
      return refreshing;
    }

    /** Forget the session locally (the server side is handled by the caller, if at all). */
    async function endSession(notifyOtherTabs = true) {
      const wasAuthenticated = auth.status === "authenticated";
      auth.clear();
      persistent.setMightHaveSession(false);
      if (notifyOtherTabs) broadcast({ type: "logout" });
      if (wasAuthenticated) await nuxtApp.callHook("auth:logout");
    }

    const client = $fetch.create({
      baseURL,
      credentials: "include",
      retry: 0,
      async onRequest({ request, options }) {
        volatile.beginRequest();
        if (!isAuthEndpoint(request)) {
          if (refreshing) {
            await refreshing;
          } else if (auth.token && !tokenIsFresh()) {
            if ((await refreshSession()) === "invalid") await endSession();
          }
        }
        if (auth.token) options.headers.set("Authorization", `Bearer ${auth.token}`);
      },
      onRequestError() {
        volatile.endRequest();
      },
      onResponse() {
        volatile.endRequest();
      },
    });

    // Same call signature as $fetch, plus a single refresh-and-retry when a call is rejected with 401.
    const api = (async (request: Parameters<ApiFetch>[0], options?: Parameters<ApiFetch>[1]) => {
      try {
        return await client(request, options);
      } catch (error) {
        const mayHaveSession = auth.token !== null || persistent.mightHaveSession;
        if (getHttpStatus(error) === 401 && !isAuthEndpoint(request) && mayHaveSession) {
          const result = await refreshSession();
          if (result === "ok") return await client(request, options);
          if (result === "invalid") await endSession();
        }
        throw error;
      }
    }) as ApiFetch;
    Object.assign(api, { raw: client.raw, create: client.create });

    channel?.addEventListener("message", (event: MessageEvent<AuthBroadcast>) => {
      const message = event.data;
      if (message?.type === "token") {
        auth.setToken(message.token);
        persistent.setMightHaveSession(true);
        // Signed in from another tab: pick up the user as well.
        if (auth.status !== "authenticated") {
          userRepository(api)
            .getMe()
            .then((user) => auth.setUser(user))
            .catch(() => {});
        }
      } else if (message?.type === "logout") {
        void endSession(false);
      }
    });

    return {
      provide: {
        api,
        session: {
          refresh: refreshSession,
          end: endSession,
          publish: publishToken,
        },
      },
    };
  },
});
