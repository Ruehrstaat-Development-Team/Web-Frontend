declare global {
  /** Ordered from highest to lowest; `none` = not ranked. */
  type SquadronRank = "ruehrer" | "vize-ruehrer" | "loeffler" | "bruehwuerfel" | "brei" | "none";

  /** `UserSerializer`; `isAdmin` / `isBanned` only with `?full=true`. */
  type User = {
    id: string;
    email: string;
    cmdrName: string;
    /** The user's other Elite accounts. The desktop app sends their journals with this account too. */
    altCmdrNames?: string[];
    isActivated: boolean;
    /** TOTP set up but not yet verified with a first code. */
    isTotpJustActive: boolean;
    hasTotp: boolean;
    /** Discord username, empty/null when not linked. */
    linkedDiscord: string | null;
    squadronRank: SquadronRank;
    isSquadronMember: boolean;
    isAdmin?: boolean;
    /** Writes information documents and moderates the gallery. */
    isEditor?: boolean;
    isBanned?: boolean;
  };

  /** One of the user's passkeys. A passkey that looked cloned is disabled: it can't sign in, only be removed. */
  type Passkey = {
    displayName: string;
    disabled: boolean;
  };

  /** Limited user, as listed publicly. */
  type CommanderSummary = {
    cmdrName: string;
    squadronRank: SquadronRank;
  };

  type CommanderGroup = {
    squadronRank: SquadronRank;
    users: CommanderSummary[];
  };

  type EditUserBody = {
    email?: string;
    cmdrName?: string;
    /** Replaces the list; the API trims it and drops empty names, repeats and the main commander. */
    altCmdrNames?: string[];
    isBanned?: boolean;
    isAdmin?: boolean;
    isEditor?: boolean;
    /** Membership follows the rank: `none` means not a squadron member. */
    squadronRank?: SquadronRank;
  };

  type AdminCreateUserBody = {
    email: string;
    cmdrName: string;
    password: string;
    isAdmin?: boolean;
  };

  type ChangePasswordBody = {
    oldPassword: string;
    newPassword: string;
    otp?: string;
  };

  type ChangeEmailRequestBody = {
    newEmail: string;
    password: string;
    otp?: string;
  };

  type ResetPasswordBody = {
    resetToken: string;
    password: string;
    otp?: string;
  };
}

export {};
