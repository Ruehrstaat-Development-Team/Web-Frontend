<template>
  <div>
    <div class="mb-2 flex items-baseline justify-between gap-4">
      <span v-if="dataString != null" class="hud-readout truncate text-sm text-foreground">{{ dataString }}</span>
      <span class="hud-readout ml-auto text-sm text-highlight">{{ $tn(clamped / 100, PERCENT) }}</span>
    </div>
    <div class="hud-bar relative h-1.5 w-full overflow-hidden bg-muted" role="progressbar" :aria-valuenow="Math.round(clamped)" aria-valuemin="0" aria-valuemax="100">
      <div :style="{ width: clamped + '%', background: color ?? undefined }" class="h-full transition-[width] duration-500 ease-out" :class="{ 'hud-gradient': color === null }" />
    </div>
  </div>
</template>

<script lang="ts" setup>
const props = defineProps({
  progress: {
    type: Number,
  },
  dataString: {
    type: String,
    default: null,
  },
  color: {
    type: String,
    default: null,
  },
});

/** Localized: "42.0%" in English, "42,0 %" in German. */
const PERCENT: Intl.NumberFormatOptions = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 };

const clamped = computed(() => Math.min(100, Math.max(0, Number.isFinite(props.progress) ? (props.progress as number) : 0)));
</script>

<style scoped>
/* 10% tick marks across the bar. */
.hud-bar::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), var(--background) calc(10% - 1px) 10%);
  opacity: 0.6;
}
</style>
