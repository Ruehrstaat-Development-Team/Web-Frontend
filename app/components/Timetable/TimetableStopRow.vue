<template>
  <li :class="[JOURNEY_GRID, hop ? 'py-1' : 'py-2.5']">
    <!-- Times: a layover arrives ("arr") and departs ("dep"); elsewhere the carrier only passes through -->
    <div class="grid content-start gap-1 text-right">
      <TimetableTime v-if="role === 'start'" v-bind="departure" size="lg" class="justify-end" />
      <TimetableTime v-else-if="role === 'end'" v-bind="arrival" size="lg" class="justify-end" />
      <template v-else-if="role === 'layover'">
        <span class="flex items-baseline justify-end gap-1.5">
          <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t("timetable.time.arr") }}</span>
          <TimetableTime v-bind="arrival" class="justify-end" />
        </span>
        <span class="flex items-baseline justify-end gap-1.5">
          <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t("timetable.time.dep") }}</span>
          <TimetableTime v-bind="departure" class="justify-end" />
        </span>
      </template>
      <!-- A system passed through: the departure, without a forecast nobody can make (the next stop says it's unknown) -->
      <TimetableTime v-else v-bind="passing" class="justify-end" />
    </div>

    <!-- Where it sits on the line -->
    <span class="flex justify-center" :class="hop ? 'h-6' : 'h-7'" aria-hidden="true">
      <span :data-node="stop.position" class="relative self-center" :class="[nodeClass, carrierHere && 'ring-4 ring-primary/25']" />
    </span>

    <div class="grid min-w-0 content-start gap-0.5">
      <TimetableStopDetails :timetable="timetable" :stop="stop" :role="role" :day="day" :carrier-here="carrierHere" @edit="$emit('edit', $event)" />

      <!-- A layover: how long it stays, and whether the delay eats into it -->
      <p v-if="role === 'layover'" class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        <span class="flex items-center gap-1 font-medium text-highlight"><LucideBed class="size-3.5" aria-hidden="true" />{{ $t("timetable.layover") }}</span>
        <span v-if="stop.noStay" class="font-semibold text-destructive">{{ $t("timetable.no-stay") }}</span>
        <template v-else>
          <span v-if="stay !== null">{{ $t("timetable.stay", { duration: formatDuration(stay) }) }}</span>
          <span v-else-if="!stop.departAt">{{ $t("timetable.stay-open") }}</span>
          <span v-if="stop.shortened" class="font-semibold text-amber">{{ $t("timetable.stay-shortened") }}</span>
        </template>
        <span v-if="stop.conflict && timetable.canEdit" class="text-amber">{{ $t("timetable.conflict") }}</span>
      </p>
      <!-- The owner's word to everyone -->
      <p v-if="stop.note" class="flex items-start gap-1.5 text-xs text-muted-foreground">
        <LucideStickyNote class="mt-px size-3.5 shrink-0" aria-hidden="true" />
        <span class="min-w-0 break-words">{{ stop.note }}</span>
      </p>
    </div>
  </li>
</template>

<script lang="ts" setup>
// One stop of the journey: the start, the end, a layover or waypoint, or (`hop`) a system in
// an opened section. Everything else about the system is in its popup.
const props = defineProps<{
  timetable: Timetable;
  stop: TimetableStop;
  role: "start" | "end" | "layover" | "waypoint" | "hop";
  /** The day the times are read against: a time on another day shows its weekday. */
  day: string | null;
}>();
defineEmits<{ edit: [stop: TimetableStop] }>();

const hop = computed(() => props.role === "hop");
const position = computed(() => props.timetable.position);
const reached = computed(() => props.timetable.done || props.stop.position <= position.value.stop);
const carrierHere = computed(() => !props.timetable.done && !props.timetable.offRoute && position.value.stop === props.stop.position);

const arrival = computed(() => stopTime(props.timetable, props.stop, "arrival", props.day));
const departure = computed(() => stopTime(props.timetable, props.stop, "departure", props.day));
/** A system passed through: the plan alone while the forecast is unknown. */
const passing = computed(() => (departure.value.unknown ? { ...departure.value, shown: null, delay: null, unknown: false } : departure.value));

/** Seconds a layover lasts, as forecast (else planned). */
const stay = computed(() => layoverStay(props.stop));

const nodeClass = computed(() => {
  // In the colour of its time: the start's departure, elsewhere the arrival.
  const filled = DELAY_NODE[props.role === "start" ? props.stop.departureBand : props.stop.arrivalBand];
  switch (props.role) {
    case "start":
    case "end":
      return ["size-3.5 border-2", reached.value ? filled : "border-foreground bg-card"];
    case "layover":
      return ["size-3 rotate-45 border-2", reached.value ? filled : "border-foreground bg-card"];
    case "waypoint":
      return ["size-2.5 border-2", reached.value ? filled : "border-foreground bg-card"];
    default:
      return ["size-2 border", reached.value ? filled : "border-muted-foreground bg-card"];
  }
});
</script>
