import type { NitroFetchRequest, $Fetch } from "nitropack";
import type { RegistrationResponseJSON } from "@simplewebauthn/browser";

export const userRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  // --- Session-bound ---------------------------------------------------------
  getMe() {
    return fetch<User>("users/@me", { method: "GET", query: { full: "true" } });
  },

  /** Own profile (cmdrName, other commanders). Admins may also edit others (fresh session required). */
  editUser(id: string, body: EditUserBody) {
    return fetch<MessageResponse>(`users/${id}`, { method: "PATCH", body });
  },

  changePassword(body: ChangePasswordBody) {
    return fetch<MessageResponse>("users/password", { method: "PATCH", body });
  },

  requestEmailChange(body: ChangeEmailRequestBody) {
    return fetch<MessageResponse>("users/change-email/request", { method: "POST", body });
  },

  setLocale(locale: string) {
    return fetch<MessageResponse>("users/locale", { method: "PATCH", query: { locale } });
  },

  getPasskeys() {
    return fetch<Passkey[]>("users/link/fido2/all", { method: "GET" });
  },

  // --- Fresh session (428 A2014 otherwise) ------------------------------------
  /** Starts TOTP setup; `url` is the otpauth:// URI to show as QR code. */
  beginTotp() {
    return fetch<UrlResponse>("users/totp", { method: "POST" });
  },

  /** otpauth:// URI again while setup is not yet verified. */
  getTotpSetupUrl() {
    return fetch<UrlResponse>("users/totp/verify/url", { method: "GET" });
  },

  verifyTotp(code: string) {
    return fetch<TotpVerifyResponse>("users/totp/verify", { method: "POST", body: { code } });
  },

  disableTotp(code: string) {
    return fetch<MessageResponse>("users/totp/disable", { method: "POST", body: { code } });
  },

  beginDiscordLink(redirectTo: string) {
    return fetch<UrlResponse>("users/link/discord", { method: "POST", query: { redirect_to: redirectTo } });
  },

  unlinkDiscord() {
    return fetch<SuccessResponse>("users/link/discord", { method: "DELETE" });
  },

  beginPasskeyRegistration(displayName: string) {
    return fetch<PasskeyRegistrationBegin>("users/link/fido2/begin", { method: "POST", query: { display_name: displayName } });
  },

  finishPasskeyRegistration(state: string, credential: RegistrationResponseJSON) {
    return fetch<SuccessResponse>("users/link/fido2/end", { method: "POST", query: { state }, body: credential });
  },

  removePasskey(displayName: string) {
    return fetch<SuccessResponse>(`users/link/fido2/${encodeURIComponent(displayName)}`, { method: "DELETE" });
  },

  // --- Links from emails (no session) -----------------------------------------
  activate(id: string, activation: string) {
    return fetch<MessageResponse>(`users/${id}/activate`, { method: "POST", body: { activation } });
  },

  /** `state` comes from the A2002 login error. */
  resendActivation(state: string) {
    return fetch<MessageResponse>("users/activation/resend", { method: "POST", query: { state } });
  },

  requestPasswordReset(email: string) {
    return fetch<MessageResponse>("users/password-reset/request", { method: "POST", body: { email } });
  },

  resetPassword(id: string, body: ResetPasswordBody) {
    return fetch<MessageResponse>(`users/${id}/password-reset`, { method: "PUT", body });
  },

  confirmEmailChange(id: string, emailChangeToken: string) {
    return fetch<MessageResponse>(`users/${id}/change-email`, { method: "POST", body: { emailChangeToken } });
  },

  // --- Admin --------------------------------------------------------------------
  getAllUsers() {
    return fetch<User[]>("users/admin/", { method: "GET", query: { full: "true" } });
  },

  createUser(body: AdminCreateUserBody) {
    return fetch<User>("users/admin/", { method: "POST", body });
  },

  removeTotp(id: string) {
    return fetch<MessageResponse>(`users/${id}/totp`, { method: "DELETE" });
  },

  // --- Public -------------------------------------------------------------------
  /** Commanders grouped by rank. Group order is random: sort with `compareSquadronRank`. */
  getCommanders() {
    return fetch<CommanderGroup[]>("public/cmdrs/", { method: "GET" });
  },
});
