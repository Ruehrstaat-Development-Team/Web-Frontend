<template>
  <div
    class="relative h-1.5 overflow-hidden bg-muted"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-label="label"
    :aria-valuetext="$ts('timetable.progress-value', { percent })"
  >
    <div class="h-full transition-[width] duration-500 ease-out motion-reduce:transition-none" :class="DELAY_FILL[band]" :style="{ width: `${percent}%` }" />
  </div>
</template>

<script lang="ts" setup>
// How far along its route a carrier is (by distance), in the colour of its delay.
const props = withDefaults(defineProps<{ progress: number; band?: DelayBand; label: string }>(), { band: "" });
const { $ts } = useI18n();
const percent = computed(() => Math.round(Math.min(Math.max(props.progress, 0), 1) * 100));
</script>
