/**
 * The locale dates and times are written in. The site's English is British English (en-GB in
 * nuxt.config): day, month, year and 24 hours, not the US order; German is as in Germany.
 */
export function dateLocale(locale: string): string {
  return locale === "en" || locale.startsWith("en-") ? "en-GB" : locale;
}

/** A date: 11/12/2026 (11.12.2026 in German). */
export const DATE_PARTS: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };
/** A date and its time to the minute: 11/12/2026, 15:40. */
export const DATE_TIME_PARTS: Intl.DateTimeFormatOptions = { ...DATE_PARTS, hour: "2-digit", minute: "2-digit" };
/** A time to the minute: 15:40. */
export const TIME_PARTS: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
