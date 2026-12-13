declare global {
  /** `replaced`: a newer import took its place. `done`: the carrier reached the last stop. */
  type TimetableStatus = "active" | "done" | "replaced" | "archived";
  /** How late a time runs: under 20 minutes `ok`, from 20 `late`, from 60 `very-late`; "" without a time. */
  type DelayBand = "" | "ok" | "late" | "very-late";
  type TimetableStopState = "passed" | "current" | "next" | "upcoming";
  /** A route's row on the departures board. */
  type TimetableBoardState = "planned" | "jumping" | "waiting" | "layover" | "unknown" | "done" | "ended";

  /** Set automatically from the journal. */
  type TimetableAutoNotice = "server-load" | "jump-cancelled" | "late-plot" | "off-route";
  /** What the carrier's owner can post. `other` is free text. */
  type TimetableOwnerNotice = "waiting-cargo" | "loading-tritium" | "commander-away" | "server-maintenance" | "route-change" | "other";
  type TimetableNoticeCode = TimetableAutoNotice | TimetableOwnerNotice;

  /**
   * Arrival and departure at a stop. When the plan has no clock time (the departure before it is
   * open), the offsets count seconds from the departure at stop `anchor`.
   */
  type TimetableTimes = {
    arrival: string | null;
    departure: string | null;
    arrivalOffset?: number;
    departureOffset?: number;
    anchor?: number;
  };

  type TimetableStop = {
    position: number;
    name: string;
    /** id64, as text: it may not fit a JavaScript number. */
    systemAddress: string;
    /** Light years from the stop before. */
    distance: number;
    distanceToDestination: number;
    /** A waypoint the route was plotted through. */
    waypoint: boolean;
    icyRing: boolean;
    pristine: boolean;
    tritiumInMarket: number;
    layover: boolean;
    /** When a layover goes on; null: open. */
    departAt: string | null;
    note: string;
    /** Passed by a jump further, or seen there by someone's journal. */
    skipped: boolean;
    sighted: boolean;

    planned: TimetableTimes;
    forecast: TimetableTimes;
    actual: { arrival: string | null; departure: string | null };
    /** Minutes late (negative: early). */
    arrivalDelay: number | null;
    departureDelay: number | null;
    arrivalBand: DelayBand;
    departureBand: DelayBand;
    state: TimetableStopState;
    /** A layover reached late: it still waits for its departure, or leaves right away. */
    shortened: boolean;
    noStay: boolean;
    /** The forecast can't say: an open departure lies before it, or the carrier is overdue. */
    unknown: boolean;
    /** The layover's departure lies before it could arrive. */
    conflict: boolean;

    /** The carrier's owner and admins only. */
    fuelUsed?: number;
    fuelInTank?: number;
    mustRestock?: boolean;
    restockAmount?: number;
  };

  type TimetableNotice = {
    id: string;
    kind: "auto" | "owner";
    code: TimetableNoticeCode;
    /** Free text (`other`), or the system of an `off-route` jump. */
    text: string;
    position: number;
    createdAt: string;
  };

  /** How long jumps count down right now, in seconds. */
  type JumpCountdown = {
    now: number;
    /** The game's countdown when it isn't busy. */
    base: number;
    /** Jumps of the last two hours behind `now`; 0: the usual load for the hour. */
    samples: number;
    high: boolean;
  };

  type TimetablePosition = {
    /** The last stop reached (0 before leaving). */
    stop: number;
    /** The stop a plotted jump goes to, and when it departs. */
    pending: number | null;
    departs: string | null;
    /** The next departure as forecast, when no jump is plotted. */
    nextDeparture: string | null;
    /** No jump plotted 20 minutes after it should have been; after 3 hours the departure is unknown. */
    latePlot: boolean;
    overdue: boolean;
    delay: number | null;
  };

  type TimetableCarrier = { id: string; name: string; callsign: string; currentLocation: string; owner?: string };

  type Timetable = {
    id: string;
    name: string;
    status: TimetableStatus;
    spanshJob: string;
    carrier: TimetableCarrier;
    departAt: string | null;
    distance: number;
    jumps: number;
    tritiumUsed: number;
    createdAt: string;
    endedAt: string | null;
    canEdit: boolean;
    /** Stops before this one have been reached: their plan stays as it was. */
    firstEditable: number;
    /** The carrier left or plotted: the planned departure stays. */
    departureLocked: boolean;
    position: TimetablePosition;
    done: boolean;
    positionBand: DelayBand;
    /** 0 to 1, by distance. */
    progress: number;
    countdown: JumpCountdown;
    /** Seconds the owner usually takes from arriving to plotting the next jump. */
    turnaround: number;
    /** Where the carrier is when the route doesn't have it there. */
    offRoute: string | null;
    stops: TimetableStop[];
    notices: TimetableNotice[];
    /** The carrier's owner and admins only. */
    restock?: { stops: number; amount: number };
  };

  /** A planned time and the actual or forecast one. */
  type TimetableTimePair = { planned: string | null; forecast: string | null; delay: number | null; band: DelayBand };

  type TimetableSummary = {
    id: string;
    name: string;
    status: TimetableStatus;
    carrier: TimetableCarrier;
    from: string;
    to: string;
    jumps: number;
    distance: number;
    state: TimetableBoardState;
    /** Where the carrier is, and the stop it goes to next. */
    at: string;
    next: string;
    /** The next departure, and the arrival at the end. */
    departure: TimetableTimePair;
    arrival: TimetableTimePair;
    nextLayover: { position: number; name: string; arrival: TimetableTimePair; departure: TimetableTimePair; noStay: boolean } | null;
    notice: TimetableNotice | null;
    progress: number;
    endedAt: string | null;
    createdAt: string;
  };

  type TimetableBoard = { countdown: JumpCountdown; timetables: TimetableSummary[] };

  /** A carrier the user may import a route for. */
  type TimetableCarrierChoice = {
    id: string;
    name: string;
    callsign: string;
    currentLocation: string;
    activeTimetable: string | null;
    /** Space taken (t); null until the owner's desktop app reported it. */
    usedCapacity: number | null;
  };

  type PlotRouteBody = {
    carrierId: string;
    /** The start and the destinations, in order. */
    systems: string[];
    capacityUsed: number;
  };

  /** A route spansh is plotting; the rest is empty until it is `ready`. */
  type RoutePlot = {
    job: string;
    ready: boolean;
    systems: string[];
    jumps: number;
    distance: number;
    tritiumUsed: number;
  };

  type ImportTimetableBody = {
    carrierId: string;
    /** The spansh export (the parsed file), or */
    spansh?: unknown;
    /** its results link or job. */
    spanshUrl?: string;
    departAt?: string | null;
    name?: string;
  };

  type UpdateTimetableBody = { name?: string; departAt?: string | null; status?: "active" | "archived" };
  type UpdateTimetableStopBody = { layover?: boolean; departAt?: string | null; note?: string };
  type AddTimetableNoticeBody = { code: TimetableOwnerNotice; text?: string; position?: number };
}

export {};
