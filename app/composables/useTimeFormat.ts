/**
 * Dates as the logistics and timetable pages show them, in the page's language: a full date and
 * time, a short time, a timetable's clock time and day, and "in 12 minutes" / "2 hours ago".
 * `now` ticks every 30 s so countdowns move.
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

  // Day first and 24 hours, as railways and the game print them (see `dateLocale`).
  const locale = computed(() => dateLocale($getLocale()));
  const full = computed(() => new Intl.DateTimeFormat(locale.value, DATE_TIME_PARTS));
  const short = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
  const relative = computed(() => new Intl.RelativeTimeFormat($getLocale(), { numeric: "auto" }));
  const clock = computed(() => new Intl.DateTimeFormat(locale.value, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
  const weekday = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: "short" }));
  const day = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: "short", ...DATE_PARTS }));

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

  /** "21:40": a timetable's time; the day goes on its own line. */
  function clockTime(timestamp: string) {
    const date = parse(timestamp);
    return date ? clock.value.format(date) : timestamp;
  }

  /** "Fri 21:40": a timetable's time on another day. */
  function dayClockTime(timestamp: string) {
    const date = parse(timestamp);
    return date ? `${weekday.value.format(date)} ${clock.value.format(date)}` : timestamp;
  }

  /** "Fri, 11/12/2026": the day a timetable's times are on. */
  function dayName(timestamp: string) {
    const date = parse(timestamp);
    return date ? day.value.format(date) : timestamp;
  }

  /** The same calendar day in the browser's time zone. */
  function sameDay(a: string, b: string) {
    const first = parse(a);
    const second = parse(b);
    return !!first && !!second && first.toDateString() === second.toDateString();
  }

  /** Whether the time has passed (by the ticking clock). */
  function isPast(timestamp: string) {
    const date = parse(timestamp);
    return !!date && date.getTime() <= now.value;
  }

  return { now, fullTime, shortTime, clockTime, dayClockTime, dayName, sameDay, relativeTime, isPast };
}
