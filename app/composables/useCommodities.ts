/**
 * The game's commodity list, fetched once per page load. While it loads, or if it can't be
 * loaded, lookups fall back to the journal symbol so lists still render.
 */
let pending: Promise<void> | null = null;

export function useCommodities() {
  const { $api } = useNuxtApp();
  const list = useState<Commodity[]>("commodities", () => []);
  const loaded = useState<boolean>("commodities-loaded", () => false);

  if (!loaded.value && !pending) {
    pending = commodityRepository($api)
      .list()
      .then((result) => {
        list.value = result;
        loaded.value = true;
      })
      .catch(() => {
        // Left unloaded: the next caller tries again.
      })
      .finally(() => {
        pending = null;
      });
  }

  const bySymbol = computed(() => new Map(list.value.map((item) => [item.symbol, item])));
  /** Trade commodities only: what a market or carrier can list, for "show all" views and pickers. */
  const trade = computed(() => list.value.filter((item) => item.kind === "trade"));

  function lookup(symbol: string): Commodity | undefined {
    return bySymbol.value.get(symbol.toLowerCase());
  }

  function name(symbol: string): string {
    return lookup(symbol)?.name ?? symbol;
  }

  return { list, trade, loaded, lookup, name };
}
