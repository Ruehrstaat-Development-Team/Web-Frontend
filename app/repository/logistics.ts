import type { NitroFetchRequest, $Fetch } from "nitropack";

/** Logistics operations; squadron members only. */
export const logisticsRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  listOperations(status: OperationFilter = "active") {
    return fetch<LogisticsOperationSummary[]>("logistics/operations", { method: "GET", query: { status } });
  },

  getOperation(id: string) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}`, { method: "GET" });
  },

  /** The creator takes part right away. */
  createOperation(body: CreateOperationBody) {
    return fetch<LogisticsOperation>("logistics/operations", { method: "POST", body });
  },

  /** The creator or staff. The type stays as created. */
  updateOperation(id: string, body: UpdateOperationBody) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}`, { method: "PATCH", body });
  },

  /** The creator or staff. */
  deleteOperation(id: string) {
    return fetch(`logistics/operations/${id}`, { method: "DELETE" });
  },

  /** The creator, staff and owners of the operation's carriers. */
  movePhase(id: string, phase: OperationPhase) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/phase`, { method: "PUT", body: { phase } });
  },

  join(id: string) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/participants/me`, { method: "PUT" });
  },

  leave(id: string) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/participants/me`, { method: "DELETE" });
  },

  /** The carrier's owner or an admin. Its space for the operation follows the game. */
  addCarrier(id: string, carrierId: string) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/carriers/${carrierId}`, { method: "PUT", body: {} });
  },

  /** The carrier's owner or an admin: limits the space it gives the operation, or with null lets it follow the game. */
  limitCarrierSpace(id: string, carrierId: string, space: number | null) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/carriers/${carrierId}`, { method: "PUT", body: space === null ? { followGame: true } : { space } });
  },

  /** The carrier's owner, an admin or the operation's creator: links one of the carrier's timetables, or with null unlinks it. */
  linkRoute(id: string, carrierId: string, routeId: string | null) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/carriers/${carrierId}/route`, { method: "PUT", body: { routeId } });
  },

  /** The carrier's owner, an admin or the operation's creator. */
  removeCarrier(id: string, carrierId: string) {
    return fetch<LogisticsOperation>(`logistics/operations/${id}/carriers/${carrierId}`, { method: "DELETE" });
  },

  /** Construction sites seen with the desktop app in the last 90 days. */
  listSites() {
    return fetch<ConstructionSiteSummary[]>("logistics/sites", { method: "GET" });
  },

  /** Community goals members' desktop apps reported in the last 30 days, running ones first. */
  listGoals() {
    return fetch<CommunityGoalSummary[]>("logistics/goals", { method: "GET" });
  },
});
