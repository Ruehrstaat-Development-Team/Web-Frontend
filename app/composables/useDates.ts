/** Dates and times in the page's language, day first: 11/12/2026, 11/12/2026, 15:40 and 15:40. */
export function useDates() {
  const { $getLocale } = useI18n();
  const locale = computed(() => dateLocale($getLocale()));
  const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, DATE_PARTS));
  const dateTimeFormat = computed(() => new Intl.DateTimeFormat(locale.value, DATE_TIME_PARTS));
  const timeFormat = computed(() => new Intl.DateTimeFormat(locale.value, TIME_PARTS));

  function parse(value: string | number | Date) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function date(value: string | number | Date) {
    const parsed = parse(value);
    return parsed ? dateFormat.value.format(parsed) : String(value);
  }

  function dateTime(value: string | number | Date) {
    const parsed = parse(value);
    return parsed ? dateTimeFormat.value.format(parsed) : String(value);
  }

  function time(value: string | number | Date) {
    const parsed = parse(value);
    return parsed ? timeFormat.value.format(parsed) : String(value);
  }

  return { locale, date, dateTime, time };
}
