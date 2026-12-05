import type { NitroFetchRequest, $Fetch } from "nitropack";
import type { AuthenticationResponseJSON } from "@simplewebauthn/browser";

export const authRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  register(body: RegisterBody) {
    return fetch<MessageResponse>("auth/register", { method: "POST", body });
  },

  /** Rejects with 428 A2003 (+ `state`) when a TOTP code is needed, 428 A2002 (+ `state`) when not activated. */
  login(credentials: Credentials) {
    return fetch<TokenResponse>("auth/login", { method: "POST", body: credentials });
  },

  /** Second login step. A wrong code rejects with a *new* `state` to retry with. Backup codes are accepted too. */
  loginTotp(state: string, code: string) {
    return fetch<TokenResponse>("auth/login/totp", { method: "POST", body: { state, code } });
  },

  beginPasskeyLogin() {
    return fetch<PasskeyLoginBegin>("auth/login/fido2/begin", { method: "POST" });
  },

  finishPasskeyLogin(state: string, credential: AuthenticationResponseJSON) {
    return fetch<TokenResponse>("auth/login/fido2/end", { method: "POST", query: { state }, body: credential });
  },

  /** Returns the Discord authorize URL. After Discord, the API redirects to `redirectTo?success=true|false`. */
  beginDiscordLogin(redirectTo: string) {
    return fetch<UrlResponse>("auth/login/discord", { method: "GET", query: { redirect_to: redirectTo } });
  },

  refresh() {
    return fetch<TokenResponse>("auth/refresh", { method: "POST" });
  },

  logout() {
    return fetch<MessageResponse>("auth/logout", { method: "POST" });
  },

  logoutAll() {
    return fetch<MessageResponse>("auth/logout/all", { method: "POST" });
  },

  /** Approves a desktop-app login request shown as a token. */
  approveQuickLogin(token: string) {
    return fetch<MessageResponse>("auth/quicklogin", { method: "PUT", body: { token } });
  },

  approvePassiveLogin(token: string) {
    return fetch<MessageResponse>("auth/passivelogin", { method: "PUT", body: { token } });
  },
});
