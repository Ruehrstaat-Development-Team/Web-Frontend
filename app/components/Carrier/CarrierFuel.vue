<template>
  <HudMeter :label="$ts('carrier.fields.fuel')" :total="CARRIER_FUEL_CAPACITY">
    <div class="hud-bar" role="progressbar" :aria-valuenow="fuel" aria-valuemin="0" :aria-valuemax="CARRIER_FUEL_CAPACITY" :aria-valuetext="`${$tn(fuel)} / ${$tn(CARRIER_FUEL_CAPACITY)} t`">
      <div class="h-full shrink-0 bg-amber transition-[width] duration-500 ease-out motion-reduce:transition-none" :style="{ width: `${Math.min(100, percentOf(fuel, CARRIER_FUEL_CAPACITY))}%` }" />
    </div>
    <template #legend>
      <HudMeterRow swatch="bg-amber" :value="fuel" :total="CARRIER_FUEL_CAPACITY">{{ $t("fuel-depot") }}</HudMeterRow>
    </template>
    <template #notes>
      <p class="text-xs text-muted-foreground">{{ $t("fuel-hint") }}</p>
      <p v-if="since" class="text-xs text-muted-foreground">{{ $t("journal-time", { time: since }) }}</p>
    </template>
  </HudMeter>
</template>

<script lang="ts" setup>
// The carrier's tritium depot, laid out like its capacity below it.
defineProps<{
  fuel: number;
  /** When the game last reported it, formatted. */
  since?: string;
}>();

const { $ts } = useI18n();
</script>
