import type { NitroFetchRequest, $Fetch } from "nitropack";

export const carrierRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  // --- Public (limited: no ownerId, no stats) ---------------------------------
  getPublicCarriers() {
    return fetch<Carrier[]>("public/carrier/", { method: "GET" });
  },

  /** Grouped by category, already in display order (flagship, freighter, support vessel, other). */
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

  /** Full carrier; 403 when the user is neither owner nor admin. */
  getCarrier(id: string) {
    return fetch<Carrier>(`carrier/${id}`, { method: "GET", query: { full: "true" } });
  },

  createCarrier(body: CreateCarrierBody) {
    return fetch<Carrier>("carrier/", { method: "POST", body });
  },

  /** Partial update (owner or admin). Resolves `{ edited: false }` when nothing changed. */
  updateCarrier(id: string, body: UpdateCarrierBody) {
    return fetch<{ edited: boolean }>(`carrier/${id}`, { method: "PATCH", body });
  },

  getServices() {
    return fetch<CarrierService[]>("carrier/service", { method: "GET" });
  },

  getCategories() {
    return fetch<CarrierCategory[]>("carrier/category", { method: "GET" });
  },

  getDockingAccessOptions() {
    return fetch<DockingAccess[]>("carrier/docking", { method: "GET" });
  },
});
