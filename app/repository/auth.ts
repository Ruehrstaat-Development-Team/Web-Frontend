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

  /** Second login step. A wrong code rejects with 403 A4003 and the `state` to retry with. Backup codes are accepted too. */
  loginTotp(state: string, code: string) {
    return fetch<TokenResponse>("auth/login/totp", { method: "POST", body: { state, code } });
  },

  /**
   * Second step of a Discord login (`?success=mfa`): the pending login is in the HttpOnly `discord_mfa`
   * cookie, so no `state` is sent. A wrong code (403 A4003) keeps the cookie for a retry; any other
   * answer ends the login.
   */
  loginDiscordTotp(code: string) {
    return fetch<TokenResponse>("auth/login/totp", { method: "POST", body: { code } });
  },

  beginPasskeyLogin() {
    return fetch<PasskeyLoginBegin>("auth/login/fido2/begin", { method: "POST" });
  },

  finishPasskeyLogin(state: string, credential: AuthenticationResponseJSON) {
    return fetch<TokenResponse>("auth/login/fido2/end", { method: "POST", query: { state }, body: credential });
  },

  /** Returns the Discord authorize URL. After Discord, the API redirects to `redirectTo?success=true|mfa|false`. */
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

  /**
   * Approves a sign-in on another device that shows an `XXXX-XXXX` code (letters and digits; the API
   * ignores case, dashes and spaces). Needs a recent sign-in (A2014); 400 A1001 for an invalid,
   * expired or used code, 429 A9008 after too many wrong ones.
   */
  approveQuickLogin(token: string) {
    return fetch<MessageResponse>("auth/quicklogin", { method: "PUT", body: { token } });
  },

  /** Links the desktop app that asked for `token` to this account. Needs a recent sign-in (A2014). */
  approvePassiveLogin(token: string) {
    return fetch<MessageResponse>("auth/passivelogin", { method: "PUT", body: { token } });
  },

  /** Desktop apps linked to this account. */
  listDesktopDevices() {
    return fetch<DesktopDevice[]>("auth/devices");
  },

  revokeDesktopDevice(id: string) {
    return fetch<MessageResponse>(`auth/devices/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
});
