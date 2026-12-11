import { toast } from "vue-sonner";

/** Pages for squadron members and staff: `definePageMeta({ middleware: ["members"] })`. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, isLoggedIn, isMember } = useAuth();
  await ready();
  const { $localeRoute, $ts } = useNuxtApp();
  if (!isLoggedIn.value) {
    return navigateTo($localeRoute({ name: "login", query: { redirect: to.fullPath } }), { replace: true });
  }
  if (!isMember.value) {
    toast.info($ts("toasts.info.members-only"));
    return navigateTo($localeRoute({ name: "index" }), { replace: true });
  }
});
