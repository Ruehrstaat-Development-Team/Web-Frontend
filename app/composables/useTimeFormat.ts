/**
 * Dates as the logistics pages show them, in the page's language: a full date and time, a
 * short time, and "in 12 minutes" / "2 hours ago". `now` ticks every 30 s so countdowns move.
 */
export function useTimeFormat() {
  const { $getLocale } = useI18n();
  const now = useState("time-format-now", () => Date.now());
  if (import.meta.client) {
    onMounted(() => {
      const timer = setInterval(() => (now.value = Date.now()), 30_000);
      onBeforeUnmount(() => clearInterval(timer));
    });
  }

  const full = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "short" }));
  const short = computed(() => new Intl.DateTimeFormat($getLocale(), { weekday: "short", hour: "2-digit", minute: "2-digit" }));
  const relative = computed(() => new Intl.RelativeTimeFormat($getLocale(), { numeric: "auto" }));

  function parse(timestamp: string) {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function fullTime(timestamp: string) {
    const date = parse(timestamp);
    return date ? full.value.format(date) : timestamp;
  }

  function shortTime(timestamp: string) {
    const date = parse(timestamp);
    return date ? short.value.format(date) : timestamp;
  }

  function relativeTime(timestamp: string) {
    const date = parse(timestamp);
    if (!date) return timestamp;
    const minutes = Math.round((date.getTime() - now.value) / 60_000);
    if (Math.abs(minutes) < 60) return relative.value.format(minutes, "minute");
    if (Math.abs(minutes) < 48 * 60) return relative.value.format(Math.round(minutes / 60), "hour");
    return relative.value.format(Math.round(minutes / 1440), "day");
  }

  /** Whether the time has passed (by the ticking clock). */
  function isPast(timestamp: string) {
    const date = parse(timestamp);
    return !!date && date.getTime() <= now.value;
  }

  return { now, fullTime, shortTime, relativeTime, isPast };
}
