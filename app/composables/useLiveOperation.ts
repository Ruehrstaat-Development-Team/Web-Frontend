/**
 * Keeps a logistics operation page current: the API says "changed" whenever the operation's
 * numbers may have moved (an upload from someone's desktop app, a join, a count, a carrier
 * jumping), and `refresh` loads the operation again.
 */
export function useLiveOperation(operationId: Ref<string | null>, refresh: () => Promise<unknown>) {
  return useLiveStream(
    computed(() => (operationId.value ? `logistics/operations/${operationId.value}/live` : null)),
    refresh,
    { auth: true }
  );
}
