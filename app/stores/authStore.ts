import { defineStore } from "pinia";

export type AuthStatus = "unknown" | "authenticated" | "anonymous";

/**
 * In-memory session state. Deliberately NOT persisted: the access token lives only in
 * this tab's memory and is re-obtained from the HttpOnly refresh cookie on reload.
 */
export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: null as string | null,
    /** Access token expiry in ms since epoch. */
    expiresAt: null as number | null,
    user: null as User | null,
    status: "unknown" as AuthStatus,
  }),
  getters: {
    isLoggedIn: (state) => state.status === "authenticated" && state.user !== null,
    isAdmin: (state) => state.status === "authenticated" && !!state.user?.isAdmin,
    isEditor: (state) => state.status === "authenticated" && !!state.user?.isEditor,
    /** Admins and editors: write information documents, moderate the gallery. */
    isStaff: (state) => state.status === "authenticated" && !!(state.user?.isAdmin || state.user?.isEditor),
    /** Squadron members and staff: read members-only documents, upload to the gallery. */
    isMember: (state) => state.status === "authenticated" && !!(state.user?.isSquadronMember || state.user?.isAdmin || state.user?.isEditor),
  },
  actions: {
    setToken(token: TokenResponse) {
      this.token = token.token;
      this.expiresAt = token.expiresAt * 1000;
    },
    setUser(user: User) {
      this.user = user;
      this.status = "authenticated";
    },
    clear() {
      this.token = null;
      this.expiresAt = null;
      this.user = null;
      this.status = "anonymous";
    },
  },
  persist: false,
});
