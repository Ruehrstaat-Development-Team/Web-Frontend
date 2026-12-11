declare global {
  /** What an operation hauls for; decides where "delivered" comes from and its phases. */
  type OperationType = "colonisation" | "event" | "community-goal" | "trade" | "mining" | "supply";
  /** Every type goes through these in order; supply skips underway and selling. */
  type OperationPhase = "planning" | "loading" | "underway" | "selling" | "done";
  type OperationStatus = "active" | "archived";
  /** The list filter: running, done, archived or everything. */
  type OperationFilter = "active" | "done" | "archived" | "all";

  /** How much of a commodity one carrier or commander has. */
  type OperationHolding = { id: string; name: string; count: number };

  /**
   * One commodity an operation hauls and where it stands. `toBuy` is what nobody has yet. A
   * `fill` target ("as much as possible") requires what the carriers hold plus their room while
   * loading, afterwards what was loaded.
   */
  type OperationTarget = {
    commodity: string;
    name: string;
    category: string;
    required: number;
    fill: boolean;
    delivered: number;
    onCarriers: number;
    inShips: number;
    toBuy: number;
    /** Credits per tonne a construction site pays; only from the game. */
    payment?: number;
    carriers: OperationHolding[];
    ships: OperationHolding[];
  };

  type OperationTotals = {
    required: number;
    delivered: number;
    onCarriers: number;
    inShips: number;
    toBuy: number;
    /** Room left on the carriers for "as much as possible" targets while loading; null without such targets. */
    room: number | null;
    /** A carrier's space for the operation is unknown, so the room is larger than shown. */
    roomUnknown: boolean;
    /** Credits the participants' sales at the destination earned. */
    credits: number;
  };

  type OperationRef = { id: string; name: string };
  type OperationUser = { id: string; cmdrName: string };

  /** A construction site as a commander's desktop app last saw it. */
  type ConstructionSite = {
    marketId: string;
    name: string;
    system: string;
    stationType: string;
    /** 0 to 1. */
    progress: number;
    complete: boolean;
    failed: boolean;
    seenAt: string;
  };

  type ConstructionSiteSummary = ConstructionSite & { commodities: number; required: number; provided: number; operations: OperationRef[] };

  /** A community goal as the newest report from a member's desktop app had it. */
  type CommunityGoal = {
    /** The game's CGID. */
    id: number;
    title: string;
    system: string;
    /** The station that takes the deliveries. */
    station: string;
    expiry: string | null;
    complete: boolean;
    /** All commanders' contributions so far. */
    total: number;
    contributors: number;
    /** "Tier 5", and the tier reached so far, "Tier 3". */
    topTier: string;
    tierReached: string;
    seenAt: string;
  };

  /** A commander's part in a community goal, from their own app. */
  type CommunityGoalPlayer = {
    contribution: number;
    /** The band they are in: 75 is the top 75 %. */
    percentile: number;
    topRankSize: number;
    inTopRank: boolean;
    /** Their reward at the tier reached. */
    bonus: number;
    seenAt: string;
  };

  type CommunityGoalSummary = CommunityGoal & { operations: OperationRef[]; mine: CommunityGoalPlayer | null };

  type OperationParticipant = OperationUser & {
    joinedAt: string;
    /** Journal time of their latest ship cargo; null when their app never sent one. */
    cargoSeenAt: string | null;
    otherOperations: OperationRef[];
    /** What their desktop app reported selling at the destination. */
    sold: number;
    credits: number;
    /** Their part in the operation's community goal; null when their app hasn't reported it. */
    goal: CommunityGoalPlayer | null;
  };

  /** A scheduled carrier jump that hasn't departed yet. */
  type CarrierJump = { from: string; to: string; departs: string };

  /** A carrier's order for one of the operation's commodities: it sells `stock` at `buyPrice` and buys `demand` at `sellPrice`. */
  type CarrierOrder = { commodity: string; name: string; stock: number; buyPrice: number; demand: number; sellPrice: number };

  type OperationCarrier = {
    id: string;
    name: string;
    callsign: string;
    owner: OperationUser | null;
    addedAt: string;
    addedBy: OperationUser | null;
    /** When the owner last counted the whole hold. */
    countedAt: string | null;
    /** Whether any of its cargo is known. */
    tracked: boolean;
    otherOperations: OperationRef[];
    /** A body or system; while a jump is pending, where it still is. */
    location: string;
    /** Journal time it was seen there; null when only typed in on the website. */
    locationSince: string | null;
    jump: CarrierJump | null;
    atDestination: boolean;
    atSource: boolean;
    dockingAccess: DockingAccess;
    orders: CarrierOrder[];
    marketSeenAt: string | null;
    /** Operation cargo on board (t). */
    cargo: number;
    /**
     * The space the operation has on the carrier and what is left of it, following the game:
     * the free space at the owner's last carrier management visit, moved by trades and
     * transfers since, plus what its buy orders for the operation reserve. null while unknown.
     */
    space: number | null;
    room: number | null;
    /** The owner's limit on that space, if any. */
    spaceCap: number | null;
    /** When carrier management last showed the space. */
    spaceSeenAt: string | null;
    /** The carrier's timetable for the operation, as the departures board shows it; null when none is linked. */
    route: TimetableSummary | null;
  };

  type OperationPhaseChange = { phase: OperationPhase; at: string; by: OperationUser | null };

  type LogisticsOperation = {
    id: string;
    type: OperationType;
    name: string;
    /** The destination. */
    system: string;
    station: string;
    /** Where the cargo is loaded, if anywhere in particular. */
    sourceSystem: string;
    sourceStation: string;
    windowStart: string | null;
    windowEnd: string | null;
    notes: string;
    phase: OperationPhase;
    phases: OperationPhase[];
    history: OperationPhaseChange[];
    status: OperationStatus;
    site: ConstructionSite | null;
    siteMarketId: string | null;
    /** A community goal operation's goal; null until one is linked and reported. */
    goal: CommunityGoal | null;
    goalId: number | null;
    createdBy: OperationUser | null;
    createdAt: string;
    updatedAt: string;
    targets: OperationTarget[];
    totals: OperationTotals;
    participants: OperationParticipant[];
    carriers: OperationCarrier[];
    joined: boolean;
    canEdit: boolean;
    canMovePhase: boolean;
    /** A sale has shown the destination's market; before that sales match by name. */
    destinationSeen: boolean;
  };

  type LogisticsOperationSummary = {
    id: string;
    type: OperationType;
    name: string;
    system: string;
    station: string;
    phase: OperationPhase;
    phases: OperationPhase[];
    status: OperationStatus;
    windowStart: string | null;
    windowEnd: string | null;
    site: ConstructionSite | null;
    totals: OperationTotals;
    commodities: number;
    participants: number;
    carriers: number;
    joined: boolean;
    createdBy: OperationUser | null;
    updatedAt: string;
  };

  /** `required` is ignored for fill targets. */
  type OperationTargetInput = { commodity: string; required?: number; provided?: number; fill?: boolean };
  /** ISO times; both null clears the window. */
  type OperationWindowInput = { start: string | null; end: string | null };

  type CreateOperationBody = {
    type: OperationType;
    name?: string;
    system?: string;
    station?: string;
    sourceSystem?: string;
    sourceStation?: string;
    window?: OperationWindowInput;
    notes?: string;
    siteMarketId?: string;
    /** A community goal a member's app reported; its station, system and end are used. */
    goalId?: number;
    targets?: OperationTargetInput[];
  };

  type UpdateOperationBody = {
    name?: string;
    system?: string;
    station?: string;
    sourceSystem?: string;
    sourceStation?: string;
    window?: OperationWindowInput;
    notes?: string;
    status?: OperationStatus;
    /** "" unlinks the site. */
    siteMarketId?: string;
    /** 0 unlinks the community goal. */
    goalId?: number;
    targets?: OperationTargetInput[];
  };

  /** One commodity in a carrier's hold as the ledger knows it. */
  type CarrierCargoItem = { commodity: string; name: string; category: string; count: number; countedAt: string | null; changedAt: string };

  type CarrierCargo = {
    /** When the owner last counted the whole hold; unlisted commodities are 0 t since. */
    countedAt: string | null;
    items: CarrierCargoItem[];
    /** Owner and admins: everything stored, from the owner's carrier management. */
    cargoUsed?: number;
    cargoSpace?: number;
    cargoSince?: string;
    canCount: boolean;
    /** The owner keeps the tritium in the hold as reserve fuel. */
    tritiumReserve: boolean;
  };

  /** Leave tritiumReserve out to keep the setting. */
  type CountCarrierCargoBody = { items: { commodity: string; count: number }[]; wholeHold: boolean; tritiumReserve?: boolean };
}

export {};
