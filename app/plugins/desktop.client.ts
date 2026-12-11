/**
 * Inside the Ruehrstaat desktop app the first page opens with `#bridge=<port>&key=<secret>`:
 * how to reach the app's loopback bridge. Take it out of the URL before routing (and the
 * locale redirect) runs, and keep it for this window only. See useDesktop.
 */
export default defineNuxtPlugin({
  name: "desktop",
  enforce: "pre",
  setup(nuxtApp) {
    if (/[#&]bridge=/.test(window.location.hash)) {
      const params = consumeUrlFragment();
      storeDesktopBridge(params.get("bridge"), params.get("key"));
    }
    if (readDesktopBridge()) nuxtApp.hook("app:mounted", () => void useDesktop().ready());
  },
});
