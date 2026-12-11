import { toast } from "vue-sonner";

/** Admin-only pages: `definePageMeta({ middleware: ["admin"] })`. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, isLoggedIn, isAdmin } = useAuth();
  await ready();
  const { $localeRoute, $ts } = useNuxtApp();
  if (!isLoggedIn.value) {
    return navigateTo($localeRoute({ name: "login", query: { redirect: to.fullPath } }), { replace: true });
  }
  if (!isAdmin.value) {
    toast.info($ts("toasts.info.restricted-site"));
    return navigateTo($localeRoute({ name: "index" }), { replace: true });
  }
});
