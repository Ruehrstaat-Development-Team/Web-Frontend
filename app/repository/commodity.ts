import type { NitroFetchRequest, $Fetch } from "nitropack";

export const commodityRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  /** Every commodity of the game, by category and name. Public. */
  list() {
    return fetch<Commodity[]>("public/commodities", { method: "GET" });
  },
});
