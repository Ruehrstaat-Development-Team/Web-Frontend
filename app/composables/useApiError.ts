import { toast } from "vue-sonner";

/** Turns API errors into translated, user-facing messages (`errors.<code>` in the locale files). */
export function useApiError() {
  const { $ts, $has } = useI18n();

  function message(error: unknown, fallbackKey = "errors.generic"): string {
    const apiError = getApiError(error);
    if (apiError) {
      const key = `errors.${apiError.code}`;
      if ($has(key)) return $ts(key);
    }
    if (isRateLimited(error)) return $ts("errors.rate-limited");
    if (isNetworkError(error)) return $ts("errors.network");
    return $ts(fallbackKey);
  }

  function toastError(error: unknown, fallbackKey?: string) {
    toast.error(message(error, fallbackKey));
  }

  return { message, toastError };
}
