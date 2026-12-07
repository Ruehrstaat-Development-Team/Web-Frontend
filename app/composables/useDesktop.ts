import type { DesktopBridge } from "~/utils/desktopBridge";

/** The app keeps this many lines; so does the page. */
const MAX_ENTRIES = 1000;

export type DesktopConnection = "none" | "connecting" | "live" | "lost";

/**
 * Talks to the Ruehrstaat desktop app when the site runs in its window.
 *
 * The app answers on a loopback bridge whose port and secret arrive in the URL fragment (see
 * plugins/desktop.client.ts). Being reachable there is what "desktop mode" means: no flag in
 * the URL or a cookie turns it on. Everything the app may do at the API is decided by the API
 * against the app's own desktop session; desktop mode here only changes what the site shows.
 */
export function useDesktop() {
  desktop ??= createDesktop();
  return desktop;
}

let desktop: ReturnType<typeof createDesktop> | undefined;

function createDesktop() {
  const bridge = shallowRef<DesktopBridge | null>(import.meta.client ? readDesktopBridge() : null);
  const status = shallowRef<DesktopStatus | null>(null);
  const entries = shallowRef<DesktopLogEntry[]>([]);
  const connection = ref<DesktopConnection>(bridge.value ? "connecting" : "none");

  let streamAbort: AbortController | null = null;
  let retryDelay = 1000;
  let started: Promise<void> | null = null;

  async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const target = bridge.value;
    if (!target) throw new DesktopBridgeError(0, "not in the desktop app");
    const response = await fetch(`http://127.0.0.1:${target.port}${path}`, {
      method,
      cache: "no-store",
      headers: { Authorization: `Bearer ${target.key}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string; reason?: string; dir?: string } | null;
      throw new DesktopBridgeError(response.status, data?.error ?? response.statusText, data?.reason, data?.dir);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  /** Adds new entries and replaces changed ones, oldest first, keeping the newest MAX_ENTRIES. */
  function merge(incoming: DesktopLogEntry[]) {
    if (incoming.length === 0) return;
    const list = entries.value.slice();
    for (const entry of incoming) {
      const last = list.at(-1);
      if (!last || entry.seq > last.seq) {
        list.push(entry);
        continue;
      }
      // Updates are nearly always for recent lines: search from the end.
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i]!.seq === entry.seq) {
          list[i] = entry;
          break;
        }
        if (list[i]!.seq < entry.seq) break;
      }
    }
    entries.value = list.length > MAX_ENTRIES ? list.slice(list.length - MAX_ENTRIES) : list;
  }

  /** Fetches what is newer, and again what was still waiting: it may have been sent meanwhile. */
  async function catchUp() {
    const waiting = entries.value.find((entry) => entry.status === "queued");
    const after = waiting ? waiting.seq - 1 : (entries.value.at(-1)?.seq ?? 0);
    const page = await call<{ entries: DesktopLogEntry[]; latest: number }>("GET", `/journal?after=${after}`);
    merge(page.entries);
  }

  /** Reads server-sent events from the bridge with fetch (EventSource cannot send the key). */
  async function stream(signal: AbortSignal) {
    const target = bridge.value!;
    const response = await fetch(`http://127.0.0.1:${target.port}/journal/stream`, {
      headers: { Authorization: `Bearer ${target.key}` },
      cache: "no-store",
      signal,
    });
    if (!response.ok || !response.body) throw new DesktopBridgeError(response.status, "stream refused");

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += value;
      let end: number;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let event = "message";
        let data = "";
        for (const line of block.split("\n")) {
          if (line.startsWith("event: ")) event = line.slice(7);
          else if (line.startsWith("data: ")) data += line.slice(6);
        }
        if (!data) continue;
        const payload = JSON.parse(data);
        if (event === "status") {
          status.value = payload as DesktopStatus;
        } else if (event === "entry" || event === "update") {
          merge([payload as DesktopLogEntry]);
        } else if (event === "hello") {
          // Subscribed: now fetch what was written before, so nothing falls in between.
          connection.value = "live";
          retryDelay = 1000;
          await catchUp();
        }
      }
    }
  }

  async function run() {
    while (bridge.value) {
      streamAbort = new AbortController();
      try {
        await stream(streamAbort.signal);
      } catch {
        if (streamAbort.signal.aborted) return;
      }
      connection.value = "lost";
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
      retryDelay = Math.min(retryDelay * 2, 10_000);
      connection.value = "connecting";
    }
  }

  /** Connects once; resolves when the first answer (or failure) is known. */
  function ready(): Promise<void> {
    if (!bridge.value) return Promise.resolve();
    started ??= (async () => {
      try {
        status.value = await call<DesktopStatus>("GET", "/status");
      } catch {
        connection.value = "lost";
      }
      void run();
    })();
    return started;
  }

  return {
    /** The site was opened by the desktop app (it may still be unreachable). */
    inApp: computed(() => bridge.value !== null),
    /** The app answered: desktop features can be used. */
    available: computed(() => status.value !== null && connection.value !== "lost"),
    connection: readonly(connection),
    status: readonly(status),
    entries: readonly(entries),
    ready,

    /** Starts linking the app to an account; the token is then approved at the API. */
    startLink: () => call<{ token: string; expiresAt: string; deviceName: string }>("POST", "/link"),
    cancelLink: () => call<void>("POST", "/link/cancel"),
    /** Signs the app out. Its credential is gone locally even when this rejects. */
    unlink: () => call<void>("POST", "/unlink"),
    setUploading: (enabled: boolean) => call<void>("POST", "/uploading", { enabled }),
    /**
     * Opens a file window in the app, for the game's program file or the journal folder, and
     * waits until it is closed. Resolves with the folder now read, or undefined when cancelled.
     * The site only labels the window: the folder is whatever the user picks in it.
     */
    chooseJournalFolder: (from: "game" | "folder", labels: { title: string; button: string }) => call<{ dir: string } | undefined>("POST", "/journal/folder", { from, ...labels }),
    /** Forgets the chosen folder: the app looks in the usual place again. */
    resetJournalFolder: () => call<void>("POST", "/journal/folder/reset"),
  };
}
