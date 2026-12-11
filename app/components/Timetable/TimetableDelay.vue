<template>
  <span v-if="text" class="hud-readout font-semibold whitespace-nowrap" :class="DELAY_TEXT[band || 'ok']" :title="label">
    <span aria-hidden="true">{{ text }}</span>
    <span class="sr-only">{{ label }}</span>
  </span>
</template>

<script lang="ts" setup>
// "+12", "+1 h 05", "−5" in the colour of how late it is.
const props = defineProps<{ minutes: number | null | undefined; band?: DelayBand }>();
const { $ts } = useI18n();

const text = computed(() => formatDelay(props.minutes));
const label = computed(() => {
  const minutes = props.minutes ?? 0;
  return minutes > 0 ? $ts("timetable.delay.late", { delay: formatDuration(minutes * 60) }) : $ts("timetable.delay.early", { delay: formatDuration(-minutes * 60) });
});
</script>
