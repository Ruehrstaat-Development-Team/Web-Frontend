<template>
  <HudPanel :title="$ts('market.title')" :icon="LucideStore">
    <template v-if="market" #actions>
      <time class="hud-readout text-xs text-muted-foreground" :datetime="lastChange" :title="fullTime(lastChange)">{{ shortTime(lastChange) }}</time>
    </template>

    <p v-if="!market" class="text-sm text-muted-foreground">{{ $t("market.unseen") }}</p>

    <div v-else class="grid gap-6">
      <section v-for="side in sides" :key="side.key" class="grid gap-2" :aria-labelledby="`market-${side.key}`">
        <div class="grid grid-cols-[minmax(0,1fr)_5.5rem_6.5rem] gap-x-4 text-right">
          <h3 :id="`market-${side.key}`" class="hud-label text-left text-muted-foreground">{{ $t(`market.${side.key}`) }}</h3>
          <span class="hud-label text-muted-foreground">{{ $t(`market.${side.amount}`) }}</span>
          <span class="hud-label text-muted-foreground">{{ $t("market.price") }}</span>
        </div>
        <ul class="divide-y divide-border border-y border-border">
          <li v-for="order in side.orders" :key="order.commodity" class="grid grid-cols-[minmax(0,1fr)_5.5rem_6.5rem] items-baseline gap-x-4 py-2 text-sm">
            <span class="min-w-0 truncate" :title="order.category ? `${order.name} · ${order.category}` : order.name">{{ order.name }}</span>
            <span class="hud-readout text-right">{{ $tn(side.key === "sells" ? order.stock : order.demand) }} t</span>
            <span class="hud-readout text-right text-muted-foreground">{{ $tn(side.key === "sells" ? order.buyPrice : order.sellPrice) }} cr</span>
          </li>
        </ul>
      </section>

      <p v-if="!sides.length" class="text-sm text-muted-foreground">{{ $t("market.no-orders") }}</p>

      <p v-if="soldOut.length" class="text-xs text-muted-foreground">
        <span class="font-medium text-foreground">{{ $t("market.sold-out") }}</span>
        {{ soldOut.join(", ") }}
      </p>

      <p class="text-xs text-muted-foreground">
        {{ $t(traded ? "market.seen-traded" : "market.seen", { time: fullTime(market.seenAt) }) }}
      </p>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideStore } from "@lucide/vue";

// The carrier's commodity market as a commander last opened it with the desktop app, with the
// trades counted since. Names are the game's English ones, from the commodity list.
const props = defineProps<{ market?: CarrierMarket }>();

const { $getLocale } = useI18n();

const byName = (a: CarrierMarketOrder, b: CarrierMarketOrder) => a.name.localeCompare(b.name, $getLocale());

const sides = computed(() => {
  const orders = props.market?.orders ?? [];
  return [
    { key: "sells", amount: "stock", orders: orders.filter((order) => order.stock > 0).sort(byName) },
    { key: "buys", amount: "demand", orders: orders.filter((order) => order.demand > 0).sort(byName) },
  ].filter((side) => side.orders.length);
});

/** Sell orders with nothing left: the owner still offers them. */
const soldOut = computed(() =>
  (props.market?.orders ?? [])
    .filter((order) => order.buyPrice > 0 && order.stock === 0 && order.demand === 0)
    .sort(byName)
    .map((order) => order.name)
);

const lastChange = computed(() => props.market?.updatedAt ?? props.market?.seenAt ?? "");
const traded = computed(() => !!props.market?.updatedAt && props.market.updatedAt !== props.market.seenAt);

const shortFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }));
const fullFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "short" }));

function shortTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "–" : shortFormat.value.format(date);
}

function fullTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : fullFormat.value.format(date);
}
</script>
