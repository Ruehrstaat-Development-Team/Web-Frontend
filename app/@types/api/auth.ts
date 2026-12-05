import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";

// Shapes of Ruehrstaat-API (dev) auth responses. The refresh token never appears in a
// body: the API keeps it in an HttpOnly `refresh_token` cookie.
declare global {
  /** `{ token, expiresAt }` returned by login, TOTP login, passkey login and refresh. `expiresAt` is unix seconds. */
  type TokenResponse = {
    token: string;
    expiresAt: number;
  };

  type Credentials = {
    email: string;
    password: string;
    otp?: string;
  };

  type RegisterBody = {
    email: string;
    password: string;
    nickname: string;
    cmdrName: string;
  };

  /** Every API error: `{ error, code, name }`; login 428s (A2002, A2003) add a short-lived `state`. */
  type RstApiError = {
    error: string;
    code: string;
    name: string;
    state?: string;
  };

  type MessageResponse = {
    message: string;
  };

  type UrlResponse = {
    url: string;
  };

  type SuccessResponse = {
    success: boolean;
  };

  /** go-webauthn wraps the options as `{ publicKey, mediation? }`. */
  type PasskeyLoginBegin = {
    state: string;
    options: { publicKey: PublicKeyCredentialRequestOptionsJSON; mediation?: string };
  };

  type PasskeyRegistrationBegin = {
    state: string;
    options: { publicKey: PublicKeyCredentialCreationOptionsJSON };
  };

  type TotpVerifyResponse = {
    message: string;
    /** One-time backup codes, shown to the user exactly once. */
    codes: string[];
  };
}

export {};
