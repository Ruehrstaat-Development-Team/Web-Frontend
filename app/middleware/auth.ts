/** Pages for signed-in users: `definePageMeta({ middleware: ["auth"] })`. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, isLoggedIn } = useAuth();
  await ready();
  if (!isLoggedIn.value) {
    const { $localeRoute } = useNuxtApp();
    return navigateTo($localeRoute({ name: "login", query: { redirect: to.fullPath } }), { replace: true });
  }
});
