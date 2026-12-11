export type TimetableStatusLine = { text: string; tone: string; pulse?: boolean };

/** Where a carrier stands on its timetable, in words: for the journey, the board and the carrier page. */
export function useTimetableText() {
  const { $ts } = useI18n();
  const { clockTime, dayClockTime, relativeTime } = useTimeFormat();

  /** The carrier on its journey: jumping, waiting for the next jump, late or off the route. */
  function carrierStatus(timetable: Timetable): TimetableStatusLine | null {
    const { position, stops } = timetable;
    if (timetable.status === "replaced" || timetable.status === "archived") return null;
    if (timetable.done) {
      const end = stops[stops.length - 1];
      const at = end && shownArrival(end);
      return { text: at ? $ts("timetable.status.arrived", { time: dayClockTime(at) }) : $ts("timetable.status.arrived-now"), tone: "text-success" };
    }
    if (timetable.offRoute) return { text: $ts("timetable.status.off-route", { system: timetable.offRoute }), tone: "text-destructive" };
    if (position.pending !== null && position.departs) {
      const system = stops[position.pending]?.name ?? "";
      return {
        text: $ts("timetable.status.jumping", { system, time: clockTime(position.departs), relative: relativeTime(position.departs) }),
        tone: "text-highlight",
        pulse: true,
      };
    }
    if (position.overdue) return { text: $ts("timetable.status.overdue"), tone: "text-destructive" };
    if (position.latePlot) return { text: $ts("timetable.status.late-plot"), tone: "text-amber" };
    if (position.nextDeparture) {
      const key = position.stop === 0 ? "timetable.status.departs" : stops[position.stop]?.layover ? "timetable.status.layover-until" : "timetable.status.next-jump";
      return { text: $ts(key, { time: dayClockTime(position.nextDeparture), relative: relativeTime(position.nextDeparture) }), tone: "" };
    }
    return { text: $ts(position.stop === 0 ? "timetable.status.departure-open" : "timetable.status.continue-open"), tone: "text-muted-foreground" };
  }

  /** A row of the departures board. */
  function boardStatus(row: TimetableSummary): TimetableStatusLine {
    const departs = row.departure.forecast ?? row.departure.planned;
    switch (row.state) {
      case "planned":
        return departs ? { text: $ts("timetable.board.planned", { relative: relativeTime(departs) }), tone: "" } : { text: $ts("timetable.board.planned-open"), tone: "text-muted-foreground" };
      case "jumping":
        return { text: $ts("timetable.board.jumping", { system: row.next, relative: departs ? relativeTime(departs) : "" }), tone: "text-highlight", pulse: true };
      case "waiting":
        return { text: $ts("timetable.board.waiting", { system: row.at }), tone: "" };
      case "layover":
        return departs
          ? { text: $ts("timetable.board.layover", { system: row.at, time: dayClockTime(departs) }), tone: "" }
          : { text: $ts("timetable.board.layover-open", { system: row.at }), tone: "" };
      case "unknown":
        return { text: $ts("timetable.board.unknown", { system: row.at }), tone: "text-destructive" };
      case "done":
        return { text: $ts("timetable.board.done", { system: row.to }), tone: "text-success" };
      default:
        return { text: $ts(`timetable.status-name.${row.status}`), tone: "text-muted-foreground" };
    }
  }

  return { carrierStatus, boardStatus };
}
