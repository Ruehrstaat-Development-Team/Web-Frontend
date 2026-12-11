/** Pages only for visitors who are not signed in (login): signed-in users continue to `?redirect` or home. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, isLoggedIn } = useAuth();
  await ready();
  if (isLoggedIn.value) {
    const { $localeRoute } = useNuxtApp();
    return navigateTo(safeRedirectTarget(to.query.redirect) ?? $localeRoute({ name: "index" }), { replace: true });
  }
});
