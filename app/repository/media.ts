import type { NitroFetchRequest, $Fetch } from "nitropack";

export const mediaRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  /** Uploads left this hour; gallery and guide images count against the same limit. */
  uploadQuota() {
    return fetch<MediaUploadQuota>("media/quota", { method: "GET" });
  },
});

/**
 * Whether `count` uploads would run into the hourly limit. Batches are refused before they start, so they
 * don't stop halfway. Without a quota (it couldn't be loaded) the API still checks each upload.
 */
export function exceedsUploadQuota(quota: MediaUploadQuota | null | undefined, count: number): boolean {
  return !!quota && !quota.unlimited && count > quota.remaining;
}
