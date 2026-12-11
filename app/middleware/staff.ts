import { toast } from "vue-sonner";

/** Pages for admins and editors: `definePageMeta({ middleware: ["staff"] })`. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, isLoggedIn, isStaff } = useAuth();
  await ready();
  const { $localeRoute, $ts } = useNuxtApp();
  if (!isLoggedIn.value) {
    return navigateTo($localeRoute({ name: "login", query: { redirect: to.fullPath } }), { replace: true });
  }
  if (!isStaff.value) {
    toast.info($ts("toasts.info.restricted-site"));
    return navigateTo($localeRoute({ name: "index" }), { replace: true });
  }
});
