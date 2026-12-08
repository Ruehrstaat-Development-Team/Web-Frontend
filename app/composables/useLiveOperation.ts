type LiveState = "connecting" | "live" | "polling";

/** After this many failed connects in a row the page polls instead, and keeps trying to connect. */
const MAX_FAILURES = 3;
const POLL_MS = 15_000;
/** Refresh the token before connecting when it expires within this. */
const TOKEN_MARGIN_MS = 60_000;

/**
 * Keeps a logistics operation page current: the API says "changed" over server-sent events
 * whenever the operation's numbers may have moved (an upload from someone's desktop app, a join,
 * a count, a carrier jumping), and `refresh` loads the operation again. Paused while the tab is hidden; polls when
 * the stream can't be opened.
 */
export function useLiveOperation(operationId: Ref<string | null>, refresh: () => Promise<unknown>) {
  const { $session } = useNuxtApp();
  const config = useRuntimeConfig();
  const auth = useAuthStore();
  const state = ref<LiveState>("connecting");

  let abort: AbortController | null = null;
  /** Counts starts and stops: a loop runs only while its number is the latest. */
  let runs = 0;
  let stopped = false;
  let failures = 0;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;

  /** Several notices in a row load the page once. */
  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      void refresh();
    }, 250);
  }

  function startPolling() {
    state.value = "polling";
    pollTimer ??= setInterval(() => void refresh(), POLL_MS);
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
  }

  async function connect(id: string, signal: AbortSignal): Promise<"ended" | "unauthorized" | "failed"> {
    if (!auth.token || (auth.expiresAt ?? 0) - Date.now() < TOKEN_MARGIN_MS) await $session.refresh();
    if (!auth.token) return "unauthorized";
    const response = await fetch(`${config.public.API_BASE_URL}logistics/operations/${id}/live`, {
      headers: { Authorization: `Bearer ${auth.token}`, Accept: "text/event-stream" },
      credentials: "include",
      cache: "no-store",
      signal,
    });
    if (response.status === 401) return "unauthorized";
    if (!response.ok || !response.body) return "failed";
    await readServerSentEvents(response.body, ({ event }) => {
      if (event === "hello") {
        // Connected: catch up on what changed while not listening.
        failures = 0;
        state.value = "live";
        stopPolling();
        scheduleRefresh();
      } else if (event === "changed") {
        scheduleRefresh();
      }
    });
    return "ended";
  }

  async function run(id: string, ticket: number) {
    // A later start or stop ends this loop; its connection is aborted, not read again.
    const current = () => ticket === runs && !stopped && operationId.value === id && !document.hidden;
    let delay = 1000;
    while (current()) {
      const controller = new AbortController();
      abort = controller;
      let result: Awaited<ReturnType<typeof connect>> = "failed";
      try {
        result = await connect(id, controller.signal);
      } catch {
        if (controller.signal.aborted) return;
      }
      if (!current()) return;
      if (result === "ended") {
        // The server ends streams now and then (and on restarts): reconnect shortly.
        delay = 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      if (result === "unauthorized") await $session.refresh();
      failures++;
      if (failures >= MAX_FAILURES) startPolling();
      else state.value = "connecting";
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(delay * 2, 10_000);
    }
  }

  function start() {
    stop(false);
    stopped = false;
    const id = operationId.value;
    if (id && !document.hidden) void run(id, runs);
  }

  function stop(final = true) {
    stopped = final;
    runs++;
    abort?.abort();
    abort = null;
    stopPolling();
  }

  function onVisibility() {
    if (document.hidden) stop(false);
    else start();
  }

  onMounted(() => {
    document.addEventListener("visibilitychange", onVisibility);
    start();
  });
  watch(operationId, start);
  onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", onVisibility);
    if (refreshTimer) clearTimeout(refreshTimer);
    stop();
  });

  return { state };
}
