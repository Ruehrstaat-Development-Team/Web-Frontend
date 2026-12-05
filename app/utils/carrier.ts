/** Blank carrier for create forms. */
export function emptyCarrier(): Carrier {
  return {
    id: "",
    marketId: "",
    name: "",
    callsign: "",
    currentLocation: "",
    dockingAccess: "all",
    services: [],
    category: "other",
    owner: "",
    ownerId: "",
    fuelLevel: 0,
    cargoSpace: 0,
    cargoUsed: 0,
    balance: 0,
    reserveBalance: 0,
    availableBalance: 0,
  };
}

export const CARRIER_CATEGORY_ORDER: CarrierCategory[] = ["flagship", "freighter", "supportvessel", "other"];
