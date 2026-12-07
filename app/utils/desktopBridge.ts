/** How to reach the desktop app's loopback bridge: a port on 127.0.0.1 and a secret. */
export type DesktopBridge = { port: number; key: string };

/** Per window: a new app launch brings a new port and secret anyway. */
const STORAGE_KEY = "rst:desktop-bridge";

export function storeDesktopBridge(port: string | null, key: string | null) {
  const portNumber = Number(port);
  if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535 || !key || !/^[\w-]{20,}$/.test(key)) return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ port: portNumber, key } satisfies DesktopBridge));
}

export function readDesktopBridge(): DesktopBridge | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<DesktopBridge> | null;
    return value && typeof value.port === "number" && typeof value.key === "string" ? { port: value.port, key: value.key } : null;
  } catch {
    return null;
  }
}

/** An error answer from the bridge. `reason` and `dir` come with errors the site explains. */
export class DesktopBridgeError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly reason?: string,
    readonly dir?: string
  ) {
    super(message);
    this.name = "DesktopBridgeError";
  }
}
