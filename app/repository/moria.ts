import type { NitroFetchRequest, $Fetch } from "nitropack";

export const moriaRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  /** Media service info for carrier images (session-bound; rejects with `moria1059` when disabled). */
  getInfo() {
    return fetch<MoriaInfo>("moria/info", { method: "GET" });
  },
});
