<template>
  <HudMeter :label="$ts('carrier.fields.fuel')" :total="CARRIER_FUEL_CAPACITY">
    <div class="hud-bar" role="progressbar" :aria-valuenow="fuel" aria-valuemin="0" :aria-valuemax="CARRIER_FUEL_CAPACITY" :aria-valuetext="valueText">
      <div class="h-full shrink-0 bg-amber transition-[width] duration-500 ease-out motion-reduce:transition-none" :style="{ width: `${depotWidth}%` }" />
      <div v-if="refillWidth > 0" class="amber-hatch h-full shrink-0 transition-[width] duration-500 ease-out motion-reduce:transition-none" :style="{ width: `${refillWidth}%` }" />
    </div>
    <template #legend>
      <HudMeterRow swatch="bg-amber" :value="fuel" :total="CARRIER_FUEL_CAPACITY">{{ $t("fuel-depot") }}</HudMeterRow>
      <HudMeterRow v-if="reserve !== undefined" swatch="amber-hatch" :value="reserve">{{ $t("fuel-reserve") }}</HudMeterRow>
    </template>
    <template #notes>
      <p class="text-xs text-muted-foreground">{{ reserve === undefined ? $t("fuel-hint") : $t("fuel-reserve-hint") }}</p>
      <p v-if="since" class="text-xs text-muted-foreground">{{ $t("journal-time", { time: since }) }}</p>
    </template>
  </HudMeter>
</template>

<script lang="ts" setup>
// The carrier's tritium depot, laid out like its capacity below it. With reserve fuel in the
// hold, the stripes show how much of the empty depot it can refill; the legend has all of it.
const props = defineProps<{
  fuel: number;
  /** Tritium in the hold kept as reserve fuel (t), if the owner keeps one. */
  reserve?: number;
  /** When the game last reported the depot, formatted. */
  since?: string;
}>();

const { $ts, $tn } = useI18n();

const depotWidth = computed(() => Math.min(100, percentOf(props.fuel, CARRIER_FUEL_CAPACITY)));
const refillWidth = computed(() => Math.min(100 - depotWidth.value, percentOf(props.reserve ?? 0, CARRIER_FUEL_CAPACITY)));
const valueText = computed(() => {
  const depot = `${$tn(props.fuel)} / ${$tn(CARRIER_FUEL_CAPACITY)} t`;
  return props.reserve === undefined ? depot : `${depot}, ${$ts("fuel-reserve")} ${$tn(props.reserve)} t`;
});
</script>
