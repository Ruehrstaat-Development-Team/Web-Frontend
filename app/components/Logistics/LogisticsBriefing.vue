<template>
  <HudPanel :title="$ts('logistics-briefing.title')" :icon="LucideMegaphone" rail>
    <div class="grid gap-4">
      <p class="text-sm">{{ lead }}</p>

      <ul v-if="lines.length" class="grid gap-2">
        <li v-for="line in lines" :key="line.key" class="flex items-start gap-2.5 text-sm">
          <component :is="line.icon" class="mt-0.5 size-4 shrink-0" :class="line.tone" aria-hidden="true" />
          <span>
            <i18n-t :keypath="line.text" tag="span" :params="line.params">
              <template #carrier
                ><strong class="font-semibold">{{ line.carrier }}</strong></template
              >
            </i18n-t>
          </span>
        </li>
      </ul>
      <p v-else-if="empty" class="text-sm text-muted-foreground">{{ empty }}</p>

      <div v-if="operation.notes" class="grid gap-1 border-l-2 border-primary/40 pl-3">
        <p class="hud-label text-muted-foreground">{{ $t("logistics-briefing.notes", { name: operation.createdBy?.cmdrName ?? "" }) }}</p>
        <p class="text-sm whitespace-pre-line">{{ operation.notes }}</p>
      </div>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideArrowDownToLine, LucideArrowUpFromLine, LucideMegaphone, LucideNavigation } from "@lucide/vue";
import type { Component } from "vue";

// "What to do now": built from the carriers' markets and positions, the way a trade network
// announces a carrier ("RST Endeavour is loading Wine in Sol, buys at 32k, 18k t wanted").
const props = defineProps<{ operation: LogisticsOperation }>();

const { $ts, $tn } = useI18n();
const { shortTime, relativeTime, isPast } = useTimeFormat();

type Line = { key: string; icon: Component; tone: string; text: string; carrier: string; params: Record<string, string> };

const destination = computed(() => placeName(props.operation.station, props.operation.system) || $ts("logistics-briefing.the-destination"));
const source = computed(() => placeName(props.operation.sourceStation, props.operation.sourceSystem));
const commodities = computed(() => props.operation.targets.map((target) => target.name).join(", "));

const lead = computed(() => {
  const op = props.operation;
  const params = { destination: destination.value, source: source.value, commodities: commodities.value };
  switch (op.phase) {
    case "planning":
      return $ts("logistics-briefing.planning", params);
    case "loading":
      if (op.type === "colonisation") return $ts("logistics-briefing.loading-colonisation", params);
      if (op.type === "mining") return $ts("logistics-briefing.loading-mining", params);
      return $ts(source.value ? "logistics-briefing.loading-at" : "logistics-briefing.loading", params);
    case "underway":
      return $ts("logistics-briefing.underway", params);
    case "selling":
      return $ts(OPERATION_TYPE_INFO[op.type].delivers ? "logistics-briefing.delivering" : "logistics-briefing.selling", params);
    default:
      return $ts("logistics-briefing.done");
  }
});

/** One line per carrier order that helps now: buy orders while loading, sell orders at the destination, jumps underway. */
const lines = computed<Line[]>(() => {
  const op = props.operation;
  const out: Line[] = [];
  for (const carrier of op.carriers) {
    const where = carrier.location || "?";
    if (op.phase === "planning" || op.phase === "loading") {
      for (const order of carrier.orders.filter((o) => o.demand > 0)) {
        out.push({
          key: `${carrier.id}-${order.commodity}`,
          icon: LucideArrowDownToLine,
          tone: "text-success",
          text: "logistics-briefing.sell-to",
          carrier: carrier.name,
          params: { commodity: order.name, callsign: carrier.callsign, location: where, price: $tn(order.sellPrice), amount: $tn(order.demand) },
        });
      }
    } else if (op.phase === "underway") {
      if (carrier.jump) {
        out.push({
          key: carrier.id,
          icon: LucideNavigation,
          tone: "text-highlight",
          text: isPast(carrier.jump.departs) ? "logistics-briefing.jumped" : "logistics-briefing.jumping",
          carrier: carrier.name,
          params: { to: carrier.jump.to, at: shortTime(carrier.jump.departs), time: relativeTime(carrier.jump.departs) },
        });
      } else {
        out.push({
          key: carrier.id,
          icon: LucideNavigation,
          tone: carrier.atDestination ? "text-success" : "text-muted-foreground",
          text: carrier.atDestination ? "logistics-briefing.arrived" : "logistics-briefing.waiting",
          carrier: carrier.name,
          params: { location: where },
        });
      }
    } else if (op.phase === "selling") {
      for (const order of carrier.orders.filter((o) => o.stock > 0)) {
        out.push({
          key: `${carrier.id}-${order.commodity}`,
          icon: LucideArrowUpFromLine,
          tone: "text-highlight",
          text: OPERATION_TYPE_INFO[op.type].delivers ? "logistics-briefing.buy-from-deliver" : "logistics-briefing.buy-from",
          carrier: carrier.name,
          params: { commodity: order.name, callsign: carrier.callsign, location: where, price: $tn(order.buyPrice), amount: $tn(order.stock), destination: destination.value },
        });
      }
    }
  }
  return out;
});

/** Said when no carrier order fits the phase yet. */
const empty = computed(() => {
  const op = props.operation;
  if (!op.carriers.length) return op.phase === "done" ? "" : $ts("logistics-briefing.no-carriers");
  if (op.phase === "planning" || op.phase === "loading") return $ts("logistics-briefing.no-buy-orders", { commodities: commodities.value });
  if (op.phase === "selling") return $ts("logistics-briefing.no-sell-orders", { commodities: commodities.value });
  return "";
});
</script>
