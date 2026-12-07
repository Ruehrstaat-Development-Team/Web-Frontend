declare global {
  type CarrierCategory = "flagship" | "freighter" | "supportvessel" | "other";
  type DockingAccess = "all" | "none" | "friends" | "squadron" | "squadronfriends";

  type CarrierService = {
    /** Journal name, used as identifier in create/update bodies. */
    name: string;
    label: string;
    odyssey: boolean;
  };

  /** One commodity of a carrier's market: it sells `stock` at `buyPrice` and buys `demand` at `sellPrice`. */
  type CarrierMarketOrder = {
    /** Journal symbol, "steel". */
    commodity: string;
    /** Name and category in the language of the game of the commander who opened the market. */
    name: string;
    category: string;
    stock: number;
    buyPrice: number;
    demand: number;
    sellPrice: number;
  };

  /** The market as a commander last opened it (`seenAt`), with trades counted until `updatedAt`. */
  type CarrierMarket = {
    seenAt: string;
    updatedAt?: string;
    orders: CarrierMarketOrder[];
  };

  /**
   * `CarrierSerializer`. Public endpoints are "limited" (no `ownerId`); the stats
   * (fuel, cargo, balances) are only present for `GET /carrier/:id?full=true`.
   */
  type Carrier = {
    id: string;
    marketId: string;
    name: string;
    callsign: string;
    currentLocation: string;
    dockingAccess: DockingAccess;
    services: CarrierService[];
    category: CarrierCategory;
    owner?: string;
    ownerId?: string;
    ownerDiscordId?: string;
    fuelLevel?: number;
    /** The tritium in the hold (t), when the owner keeps it as reserve fuel. */
    fuelReserve?: number;
    cargoSpace?: number;
    cargoUsed?: number;
    balance?: number;
    reserveBalance?: number;
    availableBalance?: number;
    /** The rest of the owner's carrier management space usage (t), once their desktop app reported it. */
    servicesSpace?: number;
    shipPacksSpace?: number;
    modulePacksSpace?: number;
    cargoReserved?: number;
    /** Journal times of the space usage, the fuel and the balances, once a commander's desktop app reported them. */
    cargoSince?: string;
    fuelSince?: string;
    financeSince?: string;
    /** Single carriers only, once someone opened the market with the desktop app. */
    market?: CarrierMarket;
  };

  type CarrierGrouped = {
    category: CarrierCategory;
    carriers: Carrier[];
  };

  /** `POST /carrier/` (admin). `services` are service *names*. */
  type CreateCarrierBody = {
    marketId: string;
    name: string;
    callsign: string;
    currentLocation: string;
    dockingAccess: DockingAccess;
    allowNotorious?: boolean;
    services?: string[];
    fuelLevel?: number;
    cargoSpace?: number;
    cargoUsed?: number;
    balance?: number;
    reserveBalance?: number;
    availableBalance?: number;
    ownerId?: string | null;
    category?: CarrierCategory;
  };

  /** `PATCH /carrier/:id`: every field optional; `overrideServices` replaces instead of merging. */
  type UpdateCarrierBody = Partial<CreateCarrierBody> & {
    locationHistory?: string[];
    overrideServices?: boolean;
  };

  type MoriaCategory = {
    name: string;
    path: string;
    pattern: string;
    categories: string[];
  };

  type MoriaInfo = {
    moriaUrl: string;
    moriaCategories: MoriaCategory[];
  };
}

export {};
