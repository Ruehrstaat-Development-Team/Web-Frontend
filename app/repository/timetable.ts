import type { NitroFetchRequest, $Fetch } from "nitropack";

/** Carrier timetables from spansh routes. Everyone reads them; the carrier's owner and admins plan them. */
export const timetableRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  /** The active timetables and those that ended in the last day; `all` adds older ones. */
  board(query: { carrier?: string; all?: boolean } = {}) {
    return fetch<TimetableBoard>("public/timetables", { method: "GET", query: { carrier: query.carrier, status: query.all ? "all" : undefined } });
  },

  /** Signed in, the owner and admins also get the restock notes and `canEdit`. */
  get(id: string, signedIn = false) {
    return fetch<Timetable>(signedIn ? `timetables/${id}` : `public/timetables/${id}`, { method: "GET" });
  },

  /** The carriers the user may import a route for: their own, every one for admins. */
  importableCarriers() {
    return fetch<TimetableCarrierChoice[]>("timetables/carriers", { method: "GET" });
  },

  /** Systems whose names start with `text`, as spansh knows them. */
  searchSystems(text: string) {
    return fetch<string[]>("timetables/systems", { method: "GET", query: { q: text } });
  },

  /** The system a carrier's location (a system or one of its bodies) lies in; empty when unknown. */
  systemAt(location: string) {
    return fetch<string[]>("timetables/systems", { method: "GET", query: { at: location } });
  },

  /** Has spansh plot a route; `getPlot` tells when it is done, `importRoute` takes the job as `spanshUrl`. */
  plotRoute(body: PlotRouteBody) {
    return fetch<{ job: string }>("timetables/plots", { method: "POST", body });
  },

  getPlot(job: string) {
    return fetch<RoutePlot>(`timetables/plots/${job}`, { method: "GET" });
  },

  /** Replaces the carrier's active timetable. */
  importRoute(body: ImportTimetableBody) {
    return fetch<Timetable>("timetables", { method: "POST", body });
  },

  update(id: string, body: UpdateTimetableBody) {
    return fetch<Timetable>(`timetables/${id}`, { method: "PATCH", body });
  },

  remove(id: string) {
    return fetch(`timetables/${id}`, { method: "DELETE" });
  },

  /** Make a stop a layover (with the time it goes on, or open) or an ordinary stop again. */
  updateStop(id: string, position: number, body: UpdateTimetableStopBody) {
    return fetch<Timetable>(`timetables/${id}/stops/${position}`, { method: "PATCH", body });
  },

  addNotice(id: string, body: AddTimetableNoticeBody) {
    return fetch<Timetable>(`timetables/${id}/notices`, { method: "POST", body });
  },

  clearNotice(id: string, noticeId: string) {
    return fetch<Timetable>(`timetables/${id}/notices/${noticeId}`, { method: "DELETE" });
  },
});
