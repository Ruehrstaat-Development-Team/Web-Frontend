<template>
  <div class="hud-bar" role="img" :aria-label="label">
    <!-- Widest first: each layer counts everything before it, so they read as one bar. -->
    <div class="colonisation-layer chart-2-hatch" :style="{ width: `${widths.ships}%` }" />
    <div class="colonisation-layer bg-chart-2" :style="{ width: `${widths.carriers}%` }" />
    <div class="colonisation-layer bg-chart-1" :style="{ width: `${widths.provided}%` }" />
  </div>
</template>

<script lang="ts" setup>
// One bar, three layers against what is required: handed in, plus on carriers, plus in ships.
const props = defineProps<{
  required: number;
  provided: number;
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
  provided: percent(props.provided),
  carriers: percent(props.provided + props.onCarriers),
  ships: percent(props.provided + props.onCarriers + props.inShips),
}));

const label = computed(() =>
  $ts("colonisation.bar-label", {
    name: props.name ?? "",
    provided: $tn(props.provided),
    required: $tn(props.required),
    carriers: $tn(props.onCarriers),
    ships: $tn(props.inShips),
  })
);
</script>

<style scoped>
.colonisation-layer {
  position: absolute;
  inset-block: 0;
  left: 0;
  transition: width 500ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .colonisation-layer {
    transition: none;
  }
}
</style>
