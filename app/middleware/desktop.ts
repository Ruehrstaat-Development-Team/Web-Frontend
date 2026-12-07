/** Pages that only make sense inside the desktop app: `definePageMeta({ middleware: ["desktop"] })`. */
export default defineNuxtRouteMiddleware(async () => {
  const desktop = useDesktop();
  if (!desktop.inApp.value) {
    const { $localeRoute } = useNuxtApp();
    return navigateTo($localeRoute({ name: "index" }), { replace: true });
  }
  await desktop.ready();
});
