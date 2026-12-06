/**
 * Image URLs from the Moria media service: `{moriaUrl}/{path}/{pattern}` with `<id>` and
 * `<category>` filled in, e.g. `…/carrier/<carrierId>_thumbnail`. The info endpoint is public,
 * so visitors see the images too. It is fetched once per page load; while it loads, and when
 * Moria is disabled or unreachable, `imageUrl` returns `null` and callers show a placeholder.
 */
let pending: Promise<void> | null = null;

export function useMoria() {
  const { $api } = useNuxtApp();
  const info = useState<MoriaInfo | null>("moria-info", () => null);
  const loaded = useState<boolean>("moria-loaded", () => false);

  if (!loaded.value && !pending) {
    pending = moriaRepository($api)
      .getInfo()
      .then((result) => {
        info.value = result;
      })
      .catch(() => {
        info.value = null;
      })
      .finally(() => {
        loaded.value = true;
        pending = null;
      });
  }

  function imageUrl(collection: string, id: string, kind: string): string | null {
    const current = info.value;
    const category = current?.moriaCategories.find((entry) => entry.path === collection);
    if (!current || !category || !category.categories.includes(kind)) return null;
    const file = category.pattern.replace("<id>", encodeURIComponent(id)).replace("<category>", kind);
    return `${current.moriaUrl.replace(/\/+$/, "")}/${category.path}/${file}`;
  }

  return { info, imageUrl };
}
