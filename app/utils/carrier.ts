export const CARRIER_CATEGORY_ORDER: CarrierCategory[] = ["flagship", "freighter", "supportvessel", "other"];

/** Position of a category in the display order; unknown categories go last. */
export function carrierCategoryRank(category: string): number {
  const index = CARRIER_CATEGORY_ORDER.indexOf(category as CarrierCategory);
  return index === -1 ? CARRIER_CATEGORY_ORDER.length : index;
}

/** Display order for carrier lists: by category, then by name. */
export function compareCarriers(a: Carrier, b: Carrier): number {
  return carrierCategoryRank(a.category) - carrierCategoryRank(b.category) || a.name.localeCompare(b.name);
}

/** Fleet carrier tritium depot and cargo hold limits (tonnes). */
export const CARRIER_FUEL_CAPACITY = 1000;
export const CARRIER_CARGO_CAPACITY = 25000;

/** Carrier callsigns are three letters or digits, a dash and three more, e.g. `J9L-T5W`. */
export const CARRIER_CALLSIGN_LENGTH = 6;
export const CARRIER_CALLSIGN_PATTERN = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i;

/** The letters and digits of a callsign, upper-cased, without the dash or anything else. */
export function callsignCharacters(value: string | null | undefined): string {
  return (value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** `J9LT5W` → `J9L-T5W`; shorter input gets the dash once it reaches the second half. */
export function formatCallsign(characters: string): string {
  return characters.length > 3 ? `${characters.slice(0, 3)}-${characters.slice(3)}` : characters;
}

/** Stats are only present on full carriers (owner/admin endpoints). */
export function hasTelemetry(carrier: Carrier): carrier is Carrier & Required<Pick<Carrier, "fuelLevel" | "cargoSpace" | "cargoUsed" | "balance">> {
  return carrier.fuelLevel !== undefined && carrier.cargoSpace !== undefined;
}

export function percentOf(value: number | undefined, total: number | undefined): number {
  return value && total ? (value / total) * 100 : 0;
}

/** Owner check that works with limited carriers too (they only carry the owner's CMDR name). */
export function isCarrierOwner(carrier: Carrier, user: User | null | undefined): boolean {
  if (!user) return false;
  if (carrier.ownerId) return carrier.ownerId === user.id;
  return !!carrier.owner && carrier.owner === user.cmdrName;
}

/** Values of the carrier create/edit form. */
export type CarrierFormValues = {
  name: string;
  callsign: string;
  marketId: string;
  category: CarrierCategory;
  dockingAccess: DockingAccess;
  currentLocation: string;
  ownerId?: string;
  allowNotorious?: boolean;
  services: string[];
  fuelLevel?: number;
  cargoSpace?: number;
  cargoUsed?: number;
  balance?: number;
  reserveBalance?: number;
};

export function carrierFormValues(carrier: Carrier): CarrierFormValues {
  return {
    name: carrier.name,
    callsign: carrier.callsign,
    marketId: carrier.marketId,
    category: carrier.category,
    dockingAccess: carrier.dockingAccess,
    currentLocation: carrier.currentLocation,
    ownerId: carrier.ownerId,
    services: carrier.services.map((service) => service.name),
    fuelLevel: carrier.fuelLevel,
    cargoSpace: carrier.cargoSpace,
    cargoUsed: carrier.cargoUsed,
    balance: carrier.balance,
    reserveBalance: carrier.reserveBalance,
  };
}

/** PATCH body with only the changed fields; services are replaced as a whole. */
export function carrierUpdateBody(original: Carrier, values: CarrierFormValues, canAssignOwner: boolean): UpdateCarrierBody {
  const before = carrierFormValues(original);
  const body: UpdateCarrierBody = {};
  const scalar = ["name", "callsign", "marketId", "category", "dockingAccess", "currentLocation", "fuelLevel", "cargoSpace", "cargoUsed", "balance", "reserveBalance"] as const;
  for (const key of scalar) {
    if (values[key] !== undefined && values[key] !== before[key]) (body as Record<string, unknown>)[key] = values[key];
  }
  if (canAssignOwner && values.ownerId && values.ownerId !== before.ownerId) body.ownerId = values.ownerId;
  const sameServices = values.services.length === before.services.length && values.services.every((name) => before.services.includes(name));
  if (!sameServices) {
    body.services = values.services;
    body.overrideServices = true;
  }
  return body;
}

/** Standard services first, then Odyssey-only ones, each alphabetically. */
export function sortServices<T extends CarrierService>(services: T[]): T[] {
  return [...services].sort((a, b) => Number(a.odyssey) - Number(b.odyssey) || a.label.localeCompare(b.label));
}

/** i18n key of a commodity category as the game names it ("Industrial Materials" → `commodity.category.industrial-materials`). */
export function commodityCategoryKey(category: string): string {
  return `commodity.category.${category.trim().toLowerCase().replace(/\s+/g, "-")}`;
}
