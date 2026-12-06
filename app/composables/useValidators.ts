import { z } from "zod";

/** Zod building blocks with translated messages. Build schemas inside `computed` so they follow the locale. */
export function useValidators() {
  const { $ts } = useI18n();

  const required = () =>
    z
      .string({ required_error: $ts("validation.required") })
      .trim()
      .min(1, $ts("validation.required"));

  return {
    required,
    email: () => required().email($ts("validation.email")),
    /** New passwords must satisfy the API policy; existing ones are only required. */
    newPassword: () => z.string({ required_error: $ts("validation.required") }).refine(isStrongPassword, $ts("validation.password-policy")),
    /** Adds a "repeat password" check to an object schema with `password` + `passwordRepeat`. */
    matchingPasswords: <T extends z.ZodRawShape>(shape: T, passwordKey = "password", repeatKey = "passwordRepeat") =>
      z.object(shape).refine((values) => (values as Record<string, unknown>)[passwordKey] === (values as Record<string, unknown>)[repeatKey], {
        message: $ts("validation.password-mismatch"),
        path: [repeatKey],
      }),
  };
}
