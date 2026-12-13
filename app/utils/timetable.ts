import { LucideBan, LucideClock, LucideWrench, LucideFuel, LucideHourglass, LucideInfo, LucideMilestone, LucidePackage, LucideRoute, LucideServerCog, LucideUserX } from "@lucide/vue";
import type { Component } from "vue";

/** Delays as railway timetables colour them: on time green, from 20 minutes orange, from an hour red. */
export const DELAY_TEXT: Record<DelayBand, string> = { "": "text-muted-foreground", ok: "text-success", late: "text-amber", "very-late": "text-destructive" };
export const DELAY_FILL: Record<DelayBand, string> = { "": "bg-primary", ok: "bg-primary", late: "bg-amber", "very-late": "bg-destructive" };
/** The journey's line in the colours of the times: each jump as late as it departed. */
export const DELAY_LINE: Record<DelayBand, string> = { "": "bg-primary", ok: "bg-success", late: "bg-amber", "very-late": "bg-destructive" };
/** A stop on the journey's line the carrier has reached, in the colour of its time. */
export const DELAY_NODE: Record<DelayBand, string> = {
  "": "border-primary bg-primary",
  ok: "border-success bg-success",
  late: "border-amber bg-amber",
  "very-late": "border-destructive bg-destructive",
};
/** The journey's columns: times, the line, the systems. */
export const JOURNEY_GRID = "grid grid-cols-[5rem_1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[7rem_2rem_minmax(0,1fr)] sm:gap-x-3";

export const OWNER_NOTICES: TimetableOwnerNotice[] = ["waiting-cargo", "loading-tritium", "commander-away", "server-maintenance", "route-change", "other"];
/** As the API caps a notice's text. */
export const MAX_NOTICE_TEXT = 140;
export const MAX_TIMETABLE_NAME = 120;

export const NOTICE_ICONS: Record<TimetableNoticeCode, Component> = {
  "server-load": LucideServerCog,
  "jump-cancelled": LucideBan,
  "late-plot": LucideHourglass,
  "off-route": LucideMilestone,
  "waiting-cargo": LucidePackage,
  "loading-tritium": LucideFuel,
  "commander-away": LucideUserX,
  "server-maintenance": LucideWrench,
  "route-change": LucideRoute,
  other: LucideInfo,
};
export const NOTICE_FALLBACK_ICON = LucideClock;

/** "+12", "+1 h 05", "−5"; "" on time. Minutes, as departure boards show them. */
export function formatDelay(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes === 0) return "";
  const sign = minutes > 0 ? "+" : "−";
  const abs = Math.abs(minutes);
  if (abs < 60) return `${sign}${abs}`;
  return `${sign}${Math.floor(abs / 60)} h ${String(abs % 60).padStart(2, "0")}`;
}

/** "45 min", "2 h 30", "31 h". */
export function formatDuration(seconds: number): string {
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${String(rest).padStart(2, "0")}` : `${hours} h`;
}

/** A notice in the page's language: presets are translated, free text and detours shown as written. */
export function noticeText(notice: Pick<TimetableNotice, "code" | "text">, $ts: (key: string, params?: { system: string }) => string): string {
  if (notice.code === "other") return notice.text;
  if (notice.code === "off-route") return $ts("timetable.notice.off-route", { system: notice.text || "?" });
  return $ts(`timetable.notice.${notice.code}`);
}

/** Whether a notice is one of the delay causes the API sets, rather than the owner's. */
export function isDelayNotice(code: TimetableNoticeCode) {
  return code === "server-load" || code === "late-plot" || code === "jump-cancelled" || code === "off-route";
}

/** The spansh page of a route. */
export function spanshLink(job: string) {
  return job ? `https://spansh.co.uk/fleet-carrier/results/${job}` : "";
}

/** The time a stop row shows next to the plan: what happened, else the forecast. */
export function shownArrival(stop: TimetableStop) {
  return stop.actual.arrival ?? stop.forecast.arrival;
}
export function shownDeparture(stop: TimetableStop) {
  return stop.actual.departure ?? stop.forecast.departure;
}

/** An arrival or departure at a stop, as `TimetableTime` takes it; `day` is the day of its row. */
export function stopTime(timetable: Pick<Timetable, "stops">, stop: TimetableStop, kind: "arrival" | "departure", day: string | null) {
  const arrival = kind === "arrival";
  const happened = arrival ? stop.actual.arrival : stop.actual.departure;
  const anchor = stop.planned.anchor;
  return {
    planned: arrival ? stop.planned.arrival : stop.planned.departure,
    shown: arrival ? shownArrival(stop) : shownDeparture(stop),
    actual: !!happened,
    delay: arrival ? stop.arrivalDelay : stop.departureDelay,
    band: arrival ? stop.arrivalBand : stop.departureBand,
    unknown: stop.unknown && !happened,
    offset: (arrival ? stop.planned.arrivalOffset : stop.planned.departureOffset) ?? null,
    anchorName: anchor !== undefined ? (timetable.stops[anchor]?.name ?? "") : "",
    day,
  };
}

/** Seconds a layover lasts, as forecast (else planned); null while its departure is open. */
export function layoverStay(stop: TimetableStop): number | null {
  const arrives = shownArrival(stop) ?? stop.planned.arrival;
  const departs = shownDeparture(stop) ?? stop.planned.departure;
  if (arrives && departs) return Math.max(0, (new Date(departs).getTime() - new Date(arrives).getTime()) / 1000);
  const { arrivalOffset, departureOffset } = stop.planned;
  return arrivalOffset !== undefined && departureOffset !== undefined ? departureOffset - arrivalOffset : null;
}

/**
 * How the journey shows: the start, the end, layovers and spansh waypoints are stops; the jumps
 * between two of them fold into a section that opens to show its systems.
 */
export type JourneyPart = { kind: "stop"; stop: TimetableStop; role: "start" | "end" | "layover" | "waypoint" } | JourneySection;

export type JourneySection = {
  kind: "section";
  /** The visible stops it runs between, by position. */
  from: number;
  to: number;
  /** The systems in between, and every hop's stop (the in-between ones and `to`). */
  between: TimetableStop[];
  hops: TimetableStop[];
  distance: number;
};

export function journeyParts(stops: TimetableStop[]): JourneyPart[] {
  const last = stops.length - 1;
  const parts: JourneyPart[] = [];
  let previous = 0;
  stops.forEach((stop, index) => {
    const role = index === 0 ? "start" : index === last ? "end" : stop.layover ? "layover" : stop.waypoint ? "waypoint" : null;
    if (!role) return;
    if (index > 0) {
      const hops = stops.slice(previous + 1, index + 1);
      parts.push({
        kind: "section",
        from: previous,
        to: index,
        between: hops.slice(0, -1),
        hops,
        distance: hops.reduce((sum, hop) => sum + hop.distance, 0),
      });
    }
    parts.push({ kind: "stop", stop, role });
    previous = index;
  });
  return parts;
}

/** A spansh export as the import dialog previews it (its start and destinations); null when it isn't one. */
export function previewSpansh(data: unknown): { systems: string[]; jumps: number; distance: number; ready: boolean } | null {
  if (!data || typeof data !== "object") return null;
  const record = data as { status?: unknown; state?: unknown; result?: { jumps?: unknown } };
  if (!Array.isArray(record.result?.jumps)) return null;
  const ready = record.status === "ok" && (record.state === undefined || record.state === "completed");
  // A destination on the way is listed twice: where one leg ends and where the next starts.
  const stops = (record.result.jumps as { name?: unknown; distance?: unknown; is_desired_destination?: unknown }[]).filter((jump, index, all) => index === 0 || jump?.name !== all[index - 1]?.name);
  return {
    systems: stops.filter((stop, index) => index === 0 || index === stops.length - 1 || Number(stop?.is_desired_destination)).map((stop) => String(stop?.name ?? "")),
    jumps: Math.max(0, stops.length - 1),
    distance: stops.reduce((sum, stop) => sum + (Number(stop?.distance) || 0), 0),
    ready,
  };
}

/** A spansh results link or job id; the API checks it again. */
export function isSpanshLink(value: string) {
  const text = value.trim();
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text) || /^https?:\/\/(www\.)?spansh\.co\.uk\/.+[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(text)
  );
}
