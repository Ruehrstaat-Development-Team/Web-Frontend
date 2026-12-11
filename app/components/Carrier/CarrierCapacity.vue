<template>
  <HudMeter :label="$ts('capacity')" :total="total">
    <div class="hud-bar" role="img" :aria-label="label">
      <div
        v-for="segment in segments"
        :key="segment.key"
        :class="['h-full shrink-0 transition-[width] duration-500 ease-out motion-reduce:transition-none', segment.swatch]"
        :style="{ width: `${segment.width}%` }"
      />
    </div>
    <template #legend>
      <HudMeterRow v-for="row in rows" :key="row.key" :swatch="row.swatch" :value="row.value" :total="total">{{ $t(`capacity-${row.key}`) }}</HudMeterRow>
    </template>
    <template #notes>
      <p class="text-xs text-muted-foreground">{{ since ? $t("journal-time", { time: since }) : $t("capacity-unknown") }}</p>
    </template>
  </HudMeter>
</template>

<script lang="ts" setup>
// The carrier's capacity as the game's carrier management shows it. Installed services and
// ship/module packs are one steel-blue block: space that is built in, not traded.
const props = defineProps<{
  carrier: Carrier;
  /** When the owner's game last reported it, formatted; missing until it did. */
  since?: string;
}>();

const { $ts, $tn } = useI18n();

const SWATCH = {
  services: "bg-chart-1",
  packs: "bg-chart-1",
  cargo: "bg-chart-2",
  reserved: "chart-2-hatch",
  free: "border border-input bg-muted",
} as const;

type Part = keyof typeof SWATCH;

const total = computed(() => props.carrier.cargoSpace ?? 0);
/** Only the owner's app knows the services, packs and reservations. */
const known = computed(() => props.carrier.servicesSpace !== undefined);

const parts = computed(() => {
  const carrier = props.carrier;
  const used = {
    services: carrier.servicesSpace ?? 0,
    packs: (carrier.shipPacksSpace ?? 0) + (carrier.modulePacksSpace ?? 0),
    cargo: carrier.cargoUsed ?? 0,
    reserved: carrier.cargoReserved ?? 0,
  };
  const free = Math.max(0, total.value - used.services - used.packs - used.cargo - used.reserved);
  return { ...used, free };
});

const rows = computed(() => {
  const keys: Part[] = known.value ? ["services", "packs", "cargo", "reserved", "free"] : ["cargo", "free"];
  return keys.map((key) => ({ key, value: parts.value[key], swatch: SWATCH[key] }));
});

function share(value: number) {
  return total.value > 0 ? value / total.value : 0;
}

/** Bar segments in order; together they never overflow the bar. */
const segments = computed(() => {
  const blocks = [
    { key: "installed", value: parts.value.services + parts.value.packs, swatch: SWATCH.services },
    { key: "cargo", value: parts.value.cargo, swatch: SWATCH.cargo },
    { key: "reserved", value: parts.value.reserved, swatch: SWATCH.reserved },
  ];
  let left = 100;
  return blocks.map((block) => {
    const width = Math.min(left, share(block.value) * 100);
    left -= width;
    return { ...block, width };
  });
});

const label = computed(() => $ts("capacity-label", { used: $tn(total.value - parts.value.free), total: $tn(total.value), free: $tn(parts.value.free) }));
</script>
