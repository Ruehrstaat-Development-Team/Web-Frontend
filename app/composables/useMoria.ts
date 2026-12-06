/**
 * Image URLs from the Moria media service: `{moriaUrl}/{path}/{pattern}` with `<id>` and
 * `<category>` filled in, e.g. `…/carrier/<carrierId>_thumbnail`. The info endpoint needs a
 * session, so visitors get `null` (callers show a placeholder); so do disabled instances.
 */
let pending: Promise<void> | null = null;

export function useMoria() {
  const { $api } = useNuxtApp();
  const { isLoggedIn } = useAuth();
  const info = useState<MoriaInfo | null>("moria-info", () => null);
  const loadedFor = useState<boolean>("moria-loaded", () => false);

  async function load() {
    if (loadedFor.value || pending) return pending ?? undefined;
    pending = moriaRepository($api)
      .getInfo()
      .then((result) => {
        info.value = result;
      })
      .catch(() => {
        info.value = null;
      })
      .finally(() => {
        loadedFor.value = true;
        pending = null;
      });
    return pending;
  }

  watch(
    isLoggedIn,
    (loggedIn) => {
      if (loggedIn) load();
      else {
        info.value = null;
        loadedFor.value = false;
      }
    },
    { immediate: true }
  );

  function imageUrl(collection: string, id: string, kind: string): string | null {
    const current = info.value;
    const category = current?.moriaCategories.find((entry) => entry.path === collection);
    if (!current || !category || !category.categories.includes(kind)) return null;
    const file = category.pattern.replace("<id>", encodeURIComponent(id)).replace("<category>", kind);
    return `${current.moriaUrl.replace(/\/+$/, "")}/${category.path}/${file}`;
  }

  return { info, imageUrl };
}
