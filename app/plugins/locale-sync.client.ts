/**
 * Keeps the account's language (used for emails) in step with the UI language.
 * Synced once per user + locale; the last synced pair is remembered so reloads do not repeat it.
 */
const STORAGE_KEY = "rst:locale-synced";

export default defineNuxtPlugin({
  name: "locale-sync",
  dependsOn: ["session"],
  setup(nuxtApp) {
    const auth = useAuthStore();
    const router = useRouter();
    const userApi = userRepository(nuxtApp.$api);

    watch(
      () => [auth.status === "authenticated" ? auth.user?.id : null, nuxtApp.$getLocale(), router.currentRoute.value.path] as const,
      async ([userId, locale]) => {
        if (!userId || !locale) return;
        const key = `${userId}:${locale}`;
        if (localStorage.getItem(STORAGE_KEY) === key) return;
        localStorage.setItem(STORAGE_KEY, key);
        try {
          await userApi.setLocale(locale);
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      },
      { immediate: true }
    );
  },
});
