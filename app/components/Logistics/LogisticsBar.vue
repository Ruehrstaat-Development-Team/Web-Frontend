<template>
  <div class="hud-bar" role="img" :aria-label="label">
    <!-- Widest first: each layer counts everything before it, so they read as one bar. -->
    <div class="logistics-layer chart-2-hatch" :style="{ width: `${widths.ships}%` }" />
    <div class="logistics-layer bg-chart-2" :style="{ width: `${widths.carriers}%` }" />
    <div class="logistics-layer bg-chart-1" :style="{ width: `${widths.delivered}%` }" />
  </div>
</template>

<script lang="ts" setup>
// One bar, three layers against what is required: delivered, plus on carriers, plus in ships.
const props = defineProps<{
  required: number;
  delivered: number;
  onCarriers: number;
  inShips: number;
  /** For the screen-reader label. */
  name?: string;
}>();

const { $ts, $tn } = useI18n();

function percent(value: number) {
  if (props.required <= 0) return value > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, (value / props.required) * 100));
}

const widths = computed(() => ({
  delivered: percent(props.delivered),
  carriers: percent(props.delivered + props.onCarriers),
  ships: percent(props.delivered + props.onCarriers + props.inShips),
}));

const label = computed(() =>
  $ts("logistics.bar-label", {
    name: props.name ?? "",
    delivered: $tn(props.delivered),
    required: $tn(props.required),
    carriers: $tn(props.onCarriers),
    ships: $tn(props.inShips),
  })
);
</script>

<style scoped>
.logistics-layer {
  position: absolute;
  inset-block: 0;
  left: 0;
  transition: width 500ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .logistics-layer {
    transition: none;
  }
}
</style>
