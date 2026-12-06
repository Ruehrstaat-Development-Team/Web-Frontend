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
      // Nothing secret in here. WebKit drops Secure cookies on http://localhost, which
      // would lose the session hint (and with it the session) on every reload in dev.
      secure: import.meta.client ? window.location.protocol === "https:" : true,
    }),
  },
});
