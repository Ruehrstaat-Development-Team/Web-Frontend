/**
 * The subset of ofetch's FetchError we rely on. Checked by shape rather than `instanceof`:
 * ofetch is a transitive dependency and more than one copy can be installed.
 */
type FetchErrorLike = Error & {
  name: "FetchError";
  data?: unknown;
  statusCode?: number;
  response?: unknown;
};

export function isFetchError(error: unknown): error is FetchErrorLike {
  return error instanceof Error && error.name === "FetchError";
}

/** The fetch error itself, or the one `useAsyncData` wrapped into a NuxtError (kept as `cause`). */
function toFetchError(error: unknown): FetchErrorLike | null {
  if (isFetchError(error)) return error;
  const cause = error instanceof Error ? error.cause : undefined;
  return isFetchError(cause) ? cause : null;
}

/** API error codes the UI branches on: package letter + number, defined in the errors.go files of Ruehrstaat-API. */
export const ApiErrorCode = {
  NotActivated: "A2002",
  OtpRequired: "A2003",
  OtpRateLimited: "A2013",
  RecentAuthRequired: "A2014",
  InvalidToken: "A1001",
  InvalidEmail: "A1002",
  InvalidActivationToken: "A1003",
  InvalidResetToken: "A1004",
  InvalidEmailChangeToken: "A1006",
  InvalidState: "A1007",
  EmailDidNotChange: "A1013",
  InvalidOtp: "A1015",
  InvalidFido2Ceremony: "A1019",
  ResetNotRequested: "A2004",
  EmailChangeNotRequested: "A2005",
  OtpNotSet: "A2011",
  OtpNotVerified: "A2012",
  AlreadyActivated: "A3002",
  DiscordAlreadyLinked: "A3003",
  OtpAlreadySet: "A3004",
  OtpAlreadyVerified: "A3005",
  DuplicatePasskeyName: "A3006",
  PasskeyCloned: "A3007",
  Forbidden: "A4000",
  WrongOtp: "A4003",
  PasswordTooWeak: "A1017",
  EmailTaken: "A3001",
  UserBanned: "A4002",
  InvalidCredentials: "A4004",
  UserNotFoundOrInvalidCredentials: "A4005",
  RegistrationDisabled: "A9003",
  LoginRateLimited: "A9004",
  PasswordResetRateLimited: "A9005",
  RegistrationRateLimited: "A9006",
  MoriaDisabled: "moria1059",
  SpanshUnavailable: "TT1013",
  UnknownStartSystem: "TT1014",
  UnknownDestinationSystem: "TT1015",
} as const;

export type ApiErrorCodeValue = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

const RATE_LIMIT_CODES = new Set<string>([
  ApiErrorCode.OtpRateLimited,
  ApiErrorCode.LoginRateLimited,
  ApiErrorCode.PasswordResetRateLimited,
  ApiErrorCode.RegistrationRateLimited,
  "A9008",
  "A9009",
  "A9010",
  "A9011",
]);

/** The `{ error, code, name, state? }` body of a failed API call, or null for network/other errors. */
export function getApiError(error: unknown): RstApiError | null {
  const fetchError = toFetchError(error);
  if (!fetchError) return null;
  const data = fetchError.data as Partial<RstApiError> | undefined;
  if (!data || typeof data !== "object" || typeof data.code !== "string") return null;
  return { error: data.error ?? "", code: data.code, name: data.name ?? "", state: data.state };
}

export function isApiError(error: unknown, ...codes: string[]): boolean {
  const apiError = getApiError(error);
  return !!apiError && codes.includes(apiError.code);
}

export function isRateLimited(error: unknown): boolean {
  const apiError = getApiError(error);
  if (apiError) return RATE_LIMIT_CODES.has(apiError.code);
  return toFetchError(error)?.statusCode === 429;
}

export function getHttpStatus(error: unknown): number | undefined {
  return toFetchError(error)?.statusCode;
}

/** True when the request never got an HTTP response (offline, DNS, CORS, API down). */
export function isNetworkError(error: unknown): boolean {
  const fetchError = toFetchError(error);
  return !!fetchError && fetchError.response === undefined;
}
