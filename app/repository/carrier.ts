import type { NitroFetchRequest, $Fetch } from "nitropack";

export const carrierRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  // --- Public (limited: no ownerId, no stats) ---------------------------------
  getPublicCarriers() {
    return fetch<Carrier[]>("public/carrier/", { method: "GET" });
  },

  /** Grouped by category, carriers sorted by name within each group. Older API versions return the
   *  groups in random order, so callers sort them (see `carrierCategoryRank`).
   *  Note: unlike the other public endpoints this one currently includes `ownerId`; don't rely on it. */
  getCarriersByCategory() {
    return fetch<CarrierGrouped[]>("public/carrier/bycategory", { method: "GET" });
  },

  getPublicCarrier(id: string) {
    return fetch<Carrier>(`public/carrier/${id}`, { method: "GET" });
  },

  // --- Session-bound ------------------------------------------------------------
  /** Own carriers (admins: all carriers), with stats. */
  getMyCarriers() {
    return fetch<Carrier[]>("carrier/", { method: "GET", query: { full: "true" } });
  },

  /** Full carrier; 403 when the user is neither owner nor admin (500 for ownerless carriers, API bug). */
  getCarrier(id: string) {
    return fetch<Carrier>(`carrier/${id}`, { method: "GET", query: { full: "true" } });
  },

  createCarrier(body: CreateCarrierBody) {
    return fetch<Carrier>("carrier/", { method: "POST", body, query: { full: "true" } });
  },

  /** Partial update (owner or admin); resolves the updated carrier. Changing the owner is admin-only. */
  updateCarrier(id: string, body: UpdateCarrierBody) {
    return fetch<Carrier>(`carrier/${id}`, { method: "PATCH", body, query: { full: "true" } });
  },

  /** All known services (unordered). */
  getServices() {
    return fetch<CarrierService[]>("carrier/service", { method: "GET" });
  },

  getCategories() {
    return fetch<CarrierCategory[]>("carrier/category", { method: "GET" });
  },

  getDockingAccessOptions() {
    return fetch<DockingAccess[]>("carrier/docking", { method: "GET" });
  },

  // --- Cargo ledger (squadron members) ------------------------------------------
  getCarrierCargo(id: string) {
    return fetch<CarrierCargo>(`carrier/${id}/cargo`, { method: "GET" });
  },

  /** The carrier's owner or an admin. */
  countCarrierCargo(id: string, body: CountCarrierCargoBody) {
    return fetch<CarrierCargo>(`carrier/${id}/cargo`, { method: "PUT", body });
  },
});
