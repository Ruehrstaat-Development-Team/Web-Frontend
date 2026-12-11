<template>
  <span class="inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
    <!-- The plan: a clock time, or how long after a departure nobody set yet -->
    <span v-if="planned" class="hud-readout font-semibold" :class="size === 'lg' ? 'text-lg' : 'text-sm'">
      <span class="sr-only">{{ $t("timetable.time.planned") }}</span>{{ clock(planned) }}
    </span>
    <span v-else-if="offset !== undefined && offset !== null" class="hud-readout text-sm text-muted-foreground" :title="offsetHint">
      <span class="sr-only">{{ offsetHint }}</span><span aria-hidden="true">+{{ formatDuration(offset) }}</span>
    </span>
    <span v-else-if="!shown" class="text-sm text-muted-foreground">{{ $t("timetable.time.open") }}</span>

    <!-- Then what happened, or the forecast, coloured by how late -->
    <span v-if="unknown" class="text-xs font-semibold text-destructive">{{ $t("timetable.time.unknown") }}</span>
    <span v-else-if="shown" class="hud-readout" :class="[size === 'lg' ? 'text-base' : 'text-sm', planned ? DELAY_TEXT[band] : 'font-semibold']">
      <span class="sr-only">{{ $t(actual ? "timetable.time.actual" : "timetable.time.expected") }}</span>{{ clock(shown) }}
    </span>
    <TimetableDelay v-if="!unknown && planned" :minutes="delay" :band="band" class="text-xs" />
  </span>
</template>

<script lang="ts" setup>
// A timetable time as departure boards show it: the planned time, the actual or expected one
// next to it in the colour of the delay, and the delay. A time on another day than `day`
// carries its weekday.
const props = withDefaults(
  defineProps<{
    planned: string | null;
    shown?: string | null;
    actual?: boolean;
    delay?: number | null;
    band?: DelayBand;
    unknown?: boolean;
    /** Seconds after the departure at `anchorName`, when the plan has no clock time. */
    offset?: number | null;
    anchorName?: string;
    /** The day the row is on. */
    day?: string | null;
    size?: "sm" | "lg";
  }>(),
  { shown: null, delay: null, band: "", offset: null, anchorName: "", day: null, size: "sm" }
);

const { $ts } = useI18n();
const { clockTime, dayClockTime, sameDay } = useTimeFormat();

function clock(timestamp: string) {
  return props.day && !sameDay(props.day, timestamp) ? dayClockTime(timestamp) : clockTime(timestamp);
}

const offsetHint = computed(() => (props.offset === null ? "" : $ts("timetable.time.after", { duration: formatDuration(props.offset), system: props.anchorName || $ts("timetable.time.start") })));
</script>
