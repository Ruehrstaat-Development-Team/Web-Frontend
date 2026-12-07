import type { NitroFetchRequest, $Fetch } from "nitropack";

/** Colonisation projects; squadron members only. */
export const colonisationRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  listProjects(status: ColonisationProjectStatus | "all" = "active") {
    return fetch<ColonisationProjectSummary[]>("colonisation/projects", { method: "GET", query: { status } });
  },

  getProject(id: string) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}`, { method: "GET" });
  },

  /** The creator takes part right away. */
  createProject(body: CreateColonisationProjectBody) {
    return fetch<ColonisationProject>("colonisation/projects", { method: "POST", body });
  },

  /** The creator or staff. */
  updateProject(id: string, body: UpdateColonisationProjectBody) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}`, { method: "PATCH", body });
  },

  /** The creator or staff. */
  deleteProject(id: string) {
    return fetch(`colonisation/projects/${id}`, { method: "DELETE" });
  },

  join(id: string) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}/participants/me`, { method: "PUT" });
  },

  leave(id: string) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}/participants/me`, { method: "DELETE" });
  },

  /** The carrier's owner or an admin. */
  addCarrier(id: string, carrierId: string) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}/carriers/${carrierId}`, { method: "PUT" });
  },

  /** The carrier's owner, an admin or the project's creator. */
  removeCarrier(id: string, carrierId: string) {
    return fetch<ColonisationProject>(`colonisation/projects/${id}/carriers/${carrierId}`, { method: "DELETE" });
  },

  /** Construction sites seen with the desktop app in the last 90 days. */
  listSites() {
    return fetch<ConstructionSiteSummary[]>("colonisation/sites", { method: "GET" });
  },

  // --- Carrier cargo ledger ------------------------------------------------------------------------------------
  getCarrierCargo(carrierId: string) {
    return fetch<CarrierCargo>(`carrier/${carrierId}/cargo`, { method: "GET" });
  },

  /** The carrier's owner or an admin. */
  countCarrierCargo(carrierId: string, body: CountCarrierCargoBody) {
    return fetch<CarrierCargo>(`carrier/${carrierId}/cargo`, { method: "PUT", body });
  },
});
