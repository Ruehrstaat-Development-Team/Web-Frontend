declare global {
  /** Trade commodities are what markets and carriers deal in; the others are listed only when someone holds them. */
  type CommodityKind = "trade" | "rare" | "salvage" | "limpet";

  /** One of the game's commodities (EDCD FDevIDs list), with its English name. */
  type Commodity = {
    /** Frontier's id. */
    id: number;
    /** Journal symbol in lower case, e.g. "steel"; the key used everywhere else. */
    symbol: string;
    name: string;
    /** English category as the game names it, e.g. "Industrial Materials". */
    category: string;
    kind: CommodityKind;
  };
}

export {};
