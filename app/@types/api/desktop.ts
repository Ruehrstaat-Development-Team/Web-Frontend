// Shapes of the Ruehrstaat desktop app's loopback bridge (ruehrstaatDesktop/internal/bridge)
// and of the API's linked-device endpoints.
declare global {
  type DesktopEntryStatus = "history" | "ignored" | "skipped" | "queued" | "sent" | "rejected" | "failed";

  /** What a journal line sends to the API. */
  type DesktopAction = {
    kind: "jump" | "cancel" | "access" | "service";
    target?: string;
    operation?: string;
  };

  /** One journal line and what the app did with it. `raw` is the line itself. */
  type DesktopLogEntry = {
    seq: number;
    event: string;
    timestamp: string;
    file: string;
    status: DesktopEntryStatus;
    reason?: string;
    detail?: string;
    action?: DesktopAction;
    carrierId?: string;
    attempts?: number;
    raw: unknown;
  };

  type DesktopStatus = {
    version: string;
    os: string;
    apiUrl: string;
    deviceName: string;
    linked: boolean;
    user: { id: string; nickname: string; cmdrName: string; deviceName: string | null } | null;
    userError?: string;
    /** A link waiting for approval on this website. */
    link: { token: string; expiresAt: string; deviceName: string } | null;
    linkError?: string;
    uploading: boolean;
    /** Where the app keeps its credential: the OS credential store, or a private file. */
    secretStore: "keyring" | "file";
    journal: {
      dir: string;
      file: string;
      commander: string;
      error?: string;
      queued: number;
      sent: number;
      rejected: number;
      failed: number;
    };
  };

  /** A desktop app signed in to the account (GET /auth/devices). */
  type DesktopDevice = {
    id: string;
    deviceName: string | null;
    createdAt: string;
    lastUsedAt: string | null;
    expiresAt: string;
  };
}

export {};
