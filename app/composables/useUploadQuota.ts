/**
 * The hourly upload limit, for batches: refuse one that would run into it before it starts, instead of
 * stopping halfway. Admins have no limit.
 */
export function useUploadQuota() {
  const { $api } = useNuxtApp();
  const { $ts } = useI18n();
  const { time } = useDates();
  const mediaApi = mediaRepository($api);

  /** null when the quota can't be loaded: the API still checks each upload. */
  async function load(): Promise<MediaUploadQuota | null> {
    try {
      return await mediaApi.uploadQuota();
    } catch {
      return null;
    }
  }

  function exceededMessage(quota: MediaUploadQuota, count: number) {
    const parts = [$ts("upload-quota.exceeded", { count, remaining: quota.remaining, limit: quota.limit })];
    if (quota.resetsAt) parts.push($ts("upload-quota.resets", { time: time(quota.resetsAt) }));
    return parts.join(" ");
  }

  return { load, exceededMessage };
}
