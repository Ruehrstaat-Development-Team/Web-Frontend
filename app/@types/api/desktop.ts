// Shapes of the Ruehrstaat desktop app's loopback bridge (ruehrstaatDesktop/internal/bridge)
// and of the API's linked-device endpoints.
declare global {
  type DesktopEntryStatus = "history" | "ignored" | "skipped" | "queued" | "sent" | "rejected" | "failed";

  /** What a journal line sends to the API. */
  type DesktopAction = {
    kind: "jump" | "cancel" | "access" | "service" | "seen" | "market" | "trade" | "transfer" | "stats" | "finance" | "bank" | "fuel" | "depot" | "cargo" | "sale" | "goals";
    /** Body or system, docking access, service, commodity names or construction site. */
    target?: string;
    /** service: activate…; trade: buy or sell; transfer: tocarrier, toship or mixed; bank: deposit or withdraw. */
    operation?: string;
    /** trade, transfer, cargo, sale and stats: tonnes; fuel: tritium donated. */
    count?: number;
    /** stats and fuel: tritium in the carrier's depot. */
    fuel?: number;
    /** finance: the carrier's balance; bank: credits moved; sale: what it earned. */
    credits?: number;
    /** sale: the station, "Rackham's Peak · HIP 58832". */
    place?: string;
    /** market: how many commodities the carrier sells and buys; missing for earlier lines. */
    sells?: number;
    buys?: number;
    /** depot: how far the construction is, 0 to 1. */
    progress?: number;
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
    /** `altCmdrNames` is missing in app versions that upload every commander's journal. */
    user: { id: string; nickname: string; cmdrName: string; altCmdrNames?: string[] | null; deviceName: string | null } | null;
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
    /** Where the journal folder comes from. Missing in app versions without the setting. */
    journalFolder?: {
      /** auto: the usual place; chosen: picked on this website; env: RST_JOURNAL_DIR, fixed. */
      source: "auto" | "chosen" | "env";
      /** The folder can be worked out from the game's program file (Linux; not Windows). */
      fromGame: boolean;
    };
  };

  /** Why the app didn't take a journal folder (bridge answer 422). */
  type DesktopFolderReason = "unknown-install" | "missing" | "no-journal" | "env" | "busy";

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
