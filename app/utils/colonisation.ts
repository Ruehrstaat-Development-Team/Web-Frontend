/** One row of a commodity list being edited: a hold count or a requirement. */
export type CommodityAmount = { commodity: string; amount: number };

/** Whole tonnes, 0 or more. */
export function validAmount(amount: unknown): boolean {
  return typeof amount === "number" && Number.isInteger(amount) && amount >= 0;
}

/** Most to buy first, then by name: what the next trip should carry is on top. */
export function compareResources(locale: string) {
  return (a: ColonisationResource, b: ColonisationResource) => b.toBuy - a.toBuy || a.name.localeCompare(b.name, locale);
}

/** "Orbital Construction Site: Linnaeus Legacy" → "Linnaeus Legacy". */
export function siteShortName(name: string): string {
  const at = name.indexOf(": ");
  return at >= 0 ? name.slice(at + 2) : name;
}
