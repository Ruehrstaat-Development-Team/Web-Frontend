declare global {
  type CarrierCategory = "flagship" | "freighter" | "supportvessel" | "other";
  type DockingAccess = "all" | "none" | "friends" | "squadron" | "squadronfriends";

  type CarrierService = {
    /** Journal name, used as identifier in create/update bodies. */
    name: string;
    label: string;
    odyssey: boolean;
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
    cargoSpace?: number;
    cargoUsed?: number;
    balance?: number;
    reserveBalance?: number;
    availableBalance?: number;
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
