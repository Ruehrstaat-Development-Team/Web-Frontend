declare global {
  type ColonisationProjectStatus = "active" | "complete" | "archived";

  /** How much of a commodity one carrier or commander has. */
  type ColonisationHolding = { id: string; name: string; count: number };

  /** One required commodity and where it stands. `toBuy` is what nobody has yet. */
  type ColonisationResource = {
    commodity: string;
    name: string;
    category: string;
    required: number;
    provided: number;
    onCarriers: number;
    inShips: number;
    toBuy: number;
    /** Credits per tonne the site pays; only from the game. */
    payment?: number;
    carriers: ColonisationHolding[];
    ships: ColonisationHolding[];
  };

  type ColonisationTotals = { required: number; provided: number; onCarriers: number; inShips: number; toBuy: number };

  type ColonisationRef = { id: string; name: string };
  type ColonisationUser = { id: string; cmdrName: string };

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

  type ConstructionSiteSummary = ConstructionSite & { commodities: number; required: number; provided: number; projects: ColonisationRef[] };

  type ColonisationParticipant = ColonisationUser & {
    joinedAt: string;
    /** Journal time of their latest ship cargo; null when their app never sent one. */
    cargoSeenAt: string | null;
    otherProjects: ColonisationRef[];
  };

  type ColonisationCarrier = {
    id: string;
    name: string;
    callsign: string;
    owner: ColonisationUser | null;
    addedAt: string;
    addedBy: ColonisationUser | null;
    /** When the owner last counted the whole hold. */
    countedAt: string | null;
    /** Whether any of its cargo is known. */
    tracked: boolean;
    otherProjects: ColonisationRef[];
  };

  type ColonisationProject = {
    id: string;
    name: string;
    system: string;
    status: ColonisationProjectStatus;
    site: ConstructionSite | null;
    siteMarketId: string | null;
    createdBy: ColonisationUser | null;
    createdAt: string;
    updatedAt: string;
    resources: ColonisationResource[];
    totals: ColonisationTotals;
    participants: ColonisationParticipant[];
    carriers: ColonisationCarrier[];
    joined: boolean;
    canEdit: boolean;
  };

  type ColonisationProjectSummary = {
    id: string;
    name: string;
    system: string;
    status: ColonisationProjectStatus;
    site: ConstructionSite | null;
    totals: ColonisationTotals;
    commodities: number;
    participants: number;
    carriers: number;
    joined: boolean;
    createdBy: ColonisationUser | null;
    updatedAt: string;
  };

  type ColonisationResourceInput = { commodity: string; required: number; provided?: number };

  type CreateColonisationProjectBody = { name?: string; system?: string; siteMarketId?: string; resources?: ColonisationResourceInput[] };

  type UpdateColonisationProjectBody = {
    name?: string;
    system?: string;
    status?: ColonisationProjectStatus;
    /** "" unlinks the site. */
    siteMarketId?: string;
    resources?: ColonisationResourceInput[];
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
