export type PasswordRequirement = "length" | "upper" | "lower" | "number" | "symbol";

export const PASSWORD_MIN_LENGTH = 10;

/**
 * Mirrors the API's password policy (auth/password.go): at least 10 bytes (Go `len`),
 * with an upper- and lower-case letter, a digit and a punctuation or symbol character.
 */
export function checkPassword(password: string): Record<PasswordRequirement, boolean> {
  return {
    length: new TextEncoder().encode(password).length >= PASSWORD_MIN_LENGTH,
    upper: /\p{Lu}/u.test(password),
    lower: /\p{Ll}/u.test(password),
    number: /\p{N}/u.test(password),
    symbol: /[\p{P}\p{S}]/u.test(password),
  };
}

export function isStrongPassword(password: string): boolean {
  return Object.values(checkPassword(password)).every(Boolean);
}
