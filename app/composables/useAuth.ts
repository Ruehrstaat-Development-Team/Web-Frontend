import { startAuthentication } from "@simplewebauthn/browser";

/** sessionStorage key for where to go after the Discord round-trip. */
const DISCORD_RETURN_KEY = "rst:auth:return-to";

/** Session state and the login/logout flows. See plugins/api.ts for how tokens are handled. */
export function useAuth() {
  const store = useAuthStore();
  const { $api, $session, $sessionReady, $localePath } = useNuxtApp();
  const authApi = authRepository($api);
  const userApi = userRepository($api);

  async function reloadUser(): Promise<User> {
    const user = await userApi.getMe();
    store.setUser(user);
    return user;
  }

  async function completeLogin(token: TokenResponse): Promise<User> {
    $session.publish(token);
    return reloadUser();
  }

  return {
    user: computed(() => store.user),
    status: computed(() => store.status),
    isLoggedIn: computed(() => store.isLoggedIn),
    isAdmin: computed(() => store.isAdmin),
    isEditor: computed(() => store.isEditor),
    isStaff: computed(() => store.isStaff),
    isMember: computed(() => store.isMember),

    /** Resolves once the session restored on page load is known (logged in or not). */
    ready: () => $sessionReady,
    reloadUser,

    /** Rejects with A2003 (TOTP needed) / A2002 (not activated); read `state` with `getApiError`. */
    async login(credentials: Credentials) {
      return completeLogin(await authApi.login(credentials));
    },

    async loginTotp(state: string, code: string) {
      return completeLogin(await authApi.loginTotp(state, code));
    },

    async loginPasskey() {
      const { state, options } = await authApi.beginPasskeyLogin();
      const credential = await startAuthentication({ optionsJSON: options.publicKey });
      return completeLogin(await authApi.finishPasskeyLogin(state, credential));
    },

    /** Leaves the app for Discord; comes back to /auth/callbacks/discord. */
    async loginWithDiscord(returnTo?: string) {
      sessionStorage.setItem(DISCORD_RETURN_KEY, returnTo ?? "");
      const callback = new URL($localePath({ name: "auth-callbacks-discord" }), window.location.origin).toString();
      const { url } = await authApi.beginDiscordLogin(callback);
      window.location.assign(url);
    },

    /** Where loginWithDiscord was asked to return to; read once on the Discord callback page. */
    takeDiscordReturnTo(): string | null {
      const returnTo = sessionStorage.getItem(DISCORD_RETURN_KEY) || null;
      sessionStorage.removeItem(DISCORD_RETURN_KEY);
      return returnTo;
    },

    /** Called on the Discord callback page after `?success=true`: the API has set the refresh cookie. */
    async completeDiscordLogin(): Promise<User | null> {
      if ((await $session.refresh()) !== "ok") return null;
      return reloadUser();
    },

    /** TOTP step of a Discord login (`?success=mfa`); the API keeps the pending login in an HttpOnly cookie. */
    async loginDiscordTotp(code: string) {
      return completeLogin(await authApi.loginDiscordTotp(code));
    },

    async logout() {
      try {
        await authApi.logout();
      } finally {
        await $session.end();
      }
    },

    /** Drops the local session only, e.g. after the API revoked it (password change). */
    async forgetSession() {
      await $session.end();
    },

    /** Revokes every session of this user, on all devices. */
    async logoutAll() {
      await authApi.logoutAll();
      await $session.end();
    },
  };
}
