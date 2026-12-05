import { defineStore } from "pinia";

export const usePersistentStore = defineStore("persistent", {
  state: () => ({
    sidebarOpen: true,
    isDesktopApp: false,
    /**
     * Non-secret hint that this browser probably holds a refresh cookie. Lets anonymous
     * visitors skip the refresh round-trip on every page load.
     */
    mightHaveSession: false,
  }),
  actions: {
    setSidebarOpen(open: boolean) {
      this.sidebarOpen = open;
    },
    setIsDesktopApp(isDesktop: boolean) {
      this.isDesktopApp = isDesktop;
    },
    setMightHaveSession(value: boolean) {
      this.mightHaveSession = value;
    },
  },
  persist: {
    storage: piniaPluginPersistedstate.cookies({
      expires: new Date(new Date().getTime() + 30 * 24 * 60 * 60 * 1000),
      sameSite: "strict",
      secure: true,
    }),
  },
});
