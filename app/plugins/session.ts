/**
 * Restores the session on page load from the HttpOnly refresh cookie (if this browser
 * probably has one) and exposes `$sessionReady`, which route middleware awaits.
 */
export default defineNuxtPlugin({
  name: "session",
  dependsOn: ["api"],
  setup(nuxtApp) {
    const auth = useAuthStore();
    const persistent = usePersistentStore();
    const router = useRouter();
    const { $api, $session } = nuxtApp;

    // Earlier versions persisted the access token and the user object in cookies.
    for (const legacyCookie of ["session", "user"]) {
      useCookie(legacyCookie).value = null;
    }

    const sessionReady = (async () => {
      if (!persistent.mightHaveSession) {
        auth.clear();
        return;
      }
      const result = await $session.refresh();
      if (result !== "ok") {
        if (auth.status !== "authenticated") auth.clear();
        return;
      }
      try {
        auth.setUser(await userRepository($api).getMe());
      } catch (error) {
        if (isNetworkError(error)) auth.clear();
        else await $session.end(false);
      }
    })();

    // Session lost while browsing (logout, expiry, logout in another tab): re-run the
    // current route's middleware so protected pages send the visitor to the login.
    nuxtApp.hook("auth:logout", async () => {
      const route = router.currentRoute.value;
      await router.replace({ path: route.path, query: route.query, hash: route.hash, force: true }).catch(() => {});
    });

    return {
      provide: {
        sessionReady,
      },
    };
  },
});
