import {
  LucideConstruction,
  LucideFlag,
  LucideForklift,
  LucideFuel,
  LucideHandCoins,
  LucideNotebookPen,
  LucidePackageCheck,
  LucidePartyPopper,
  LucidePickaxe,
  LucideRepeat2,
  LucideRoute,
  LucideTrophy,
} from "@lucide/vue";
import type { Component } from "vue";

/** One row of a commodity list being edited: a hold count or a target. `fill` is "as much as possible". */
export type CommodityAmount = { commodity: string; amount: number; fill?: boolean };

/** Whole tonnes, 0 or more. */
export function validAmount(amount: unknown): boolean {
  return typeof amount === "number" && Number.isInteger(amount) && amount >= 0;
}

/** What each type of operation asks for when it is created, and how it reads. */
type OperationTypeInfo = {
  icon: Component;
  /** Linked to a construction site the desktop app has seen. */
  site: boolean;
  /** Has a station it sells or delivers at. */
  destination: boolean;
  /** Asks where the cargo is loaded (for mining: where the carrier parks). */
  source: boolean;
  /** Asks when the event runs; "end" asks only for a deadline. */
  window: "range" | "end" | null;
  /** Targets may be "as much as possible". */
  fill: boolean;
  /** Its selling phase hands cargo in rather than selling it. */
  delivers: boolean;
  /** Participants' sales at the destination count as delivered. */
  sells: boolean;
};

export const OPERATION_TYPES: OperationType[] = ["colonisation", "event", "community-goal", "trade", "mining", "supply"];

export const OPERATION_TYPE_INFO: Record<OperationType, OperationTypeInfo> = {
  colonisation: { icon: LucideConstruction, site: true, destination: false, source: false, window: null, fill: false, delivers: true, sells: false },
  event: { icon: LucidePartyPopper, site: false, destination: true, source: true, window: "range", fill: true, delivers: false, sells: true },
  "community-goal": { icon: LucideTrophy, site: false, destination: true, source: true, window: "end", fill: true, delivers: true, sells: true },
  trade: { icon: LucideRepeat2, site: false, destination: true, source: true, window: null, fill: true, delivers: false, sells: true },
  mining: { icon: LucidePickaxe, site: false, destination: true, source: true, window: null, fill: true, delivers: false, sells: true },
  supply: { icon: LucideFuel, site: false, destination: false, source: true, window: null, fill: true, delivers: false, sells: false },
};

/** The translation key of a phase as this type calls it: colonisation and goals deliver, the others sell. */
export function phaseKey(type: OperationType, phase: OperationPhase): string {
  if (phase === "selling" && OPERATION_TYPE_INFO[type].delivers) return "logistics.phase.delivering";
  return `logistics.phase.${phase}`;
}

const PHASE_ICON: Record<OperationPhase, Component> = {
  planning: LucideNotebookPen,
  loading: LucideForklift,
  underway: LucideRoute,
  selling: LucideHandCoins,
  done: LucideFlag,
};

/** The icon of a phase, matching phaseKey: delivering hands cargo in rather than selling it. */
export function phaseIcon(type: OperationType, phase: OperationPhase): Component {
  if (phase === "selling" && OPERATION_TYPE_INFO[type].delivers) return LucidePackageCheck;
  return PHASE_ICON[phase];
}

/** What the first bar layer means for this type: handed in at a site, sold, or delivered. */
export function deliveredKey(type: OperationType): string {
  if (type === "colonisation") return "logistics.handed-in";
  return OPERATION_TYPE_INFO[type].delivers || type === "supply" ? "logistics.delivered" : "logistics.sold";
}

/** The phase after this one, if any. */
export function nextPhase(operation: { phase: OperationPhase; phases: OperationPhase[] }): OperationPhase | null {
  const at = operation.phases.indexOf(operation.phase);
  return at >= 0 && at < operation.phases.length - 1 ? operation.phases[at + 1]! : null;
}

export function previousPhase(operation: { phase: OperationPhase; phases: OperationPhase[] }): OperationPhase | null {
  const at = operation.phases.indexOf(operation.phase);
  return at > 0 ? operation.phases[at - 1]! : null;
}

/** When the operation entered each phase: the latest change to it. */
export function phaseTimes(history: OperationPhaseChange[]): Partial<Record<OperationPhase, OperationPhaseChange>> {
  const out: Partial<Record<OperationPhase, OperationPhaseChange>> = {};
  for (const change of history) out[change.phase] = change;
  return out;
}

/**
 * The number that matters in the phase the operation is in: what is still to buy while loading,
 * what is on board while underway, what is still to sell or hand in at the destination, and
 * what was delivered once done. `value` null means covered.
 */
export function headline(operation: { type: OperationType; phase: OperationPhase; totals: OperationTotals }): {
  key: string;
  value: number | null;
  tone: "highlight" | "success" | "default";
} {
  const { totals, type } = operation;
  const aboard = totals.onCarriers + totals.inShips;
  switch (operation.phase) {
    case "underway":
      return { key: "logistics.headline.on-board", value: aboard, tone: "highlight" };
    case "selling":
      return { key: OPERATION_TYPE_INFO[type].delivers ? "logistics.headline.to-deliver" : "logistics.headline.to-sell", value: aboard, tone: aboard > 0 ? "highlight" : "success" };
    case "done":
      return type === "supply" ? { key: "logistics.headline.on-board", value: aboard, tone: "default" } : { key: "logistics.headline.delivered", value: totals.delivered, tone: "default" };
    default:
      return { key: "logistics.headline.to-buy", value: totals.toBuy > 0 ? totals.toBuy : null, tone: totals.toBuy > 0 ? "highlight" : "success" };
  }
}

/** Most to buy first, then by name: what the next trip should carry is on top. */
export function compareTargets(locale: string) {
  return (a: OperationTarget, b: OperationTarget) => b.toBuy - a.toBuy || a.name.localeCompare(b.name, locale);
}

/** "Orbital Construction Site: Linnaeus Legacy" → "Linnaeus Legacy". */
export function siteShortName(name: string): string {
  const at = name.indexOf(": ");
  return at >= 0 ? name.slice(at + 2) : name;
}

/** "Rackham's Peak · HIP 58832", or whichever part is known. */
export function placeName(station: string, system: string): string {
  return [station && siteShortName(station), system].filter(Boolean).join(" · ");
}

/** An ISO time as the value of a datetime-local input, in the browser's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** A datetime-local input's value as an ISO time; "" is null. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
