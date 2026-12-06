import type { Component } from "vue";
import {
  LucideCoins,
  LucideCompass,
  LucideCrosshair,
  LucideFileText,
  LucideFlag,
  LucideFlaskConical,
  LucideFootprints,
  LucideLink,
  LucidePickaxe,
  LucideShield,
  LucideShip,
  LucideTelescope,
  LucideWrench,
} from "@lucide/vue";

/** Information categories in display order, with their icons. Labels: `info-category.<key>`. */
export const INFO_CATEGORIES: { key: InfoCategory; icon: Component }[] = [
  { key: "getting-started", icon: LucideCompass },
  { key: "squadron", icon: LucideShield },
  { key: "fleet-carriers", icon: LucideShip },
  { key: "ships-outfitting", icon: LucideWrench },
  { key: "engineering", icon: LucideFlaskConical },
  { key: "trading", icon: LucideCoins },
  { key: "mining", icon: LucidePickaxe },
  { key: "exploration", icon: LucideTelescope },
  { key: "combat", icon: LucideCrosshair },
  { key: "powerplay-bgs", icon: LucideFlag },
  { key: "on-foot", icon: LucideFootprints },
  { key: "tools", icon: LucideLink },
  { key: "other", icon: LucideFileText },
];

export function infoCategoryIcon(category: InfoCategory): Component {
  return INFO_CATEGORIES.find((entry) => entry.key === category)?.icon ?? LucideFileText;
}

/** Labels: `info-visibility.<key>`, descriptions: `info-visibility.<key>-hint`. */
export const INFO_VISIBILITIES: InfoVisibility[] = ["public", "members", "staff"];

/** The first words of a text block, for the editor tree. */
export function textPreview(content: TipTapDoc | undefined, max = 60): string {
  const parts: string[] = [];
  const walk = (node: Record<string, unknown>) => {
    if (parts.join(" ").length > max) return;
    if (typeof node.text === "string") parts.push(node.text);
    for (const child of (node.content as Record<string, unknown>[] | undefined) ?? []) walk(child);
  };
  for (const node of content?.content ?? []) walk(node);
  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
