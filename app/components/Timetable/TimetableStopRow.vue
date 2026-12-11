<template>
  <li class="grid grid-cols-[5rem_1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[7rem_2rem_minmax(0,1fr)] sm:gap-x-3" :class="hop ? 'py-1.5' : 'py-2.5'">
    <!-- Times: arrival ("arr") and departure ("dep"), planned and expected -->
    <div class="grid content-start gap-1 text-right">
      <template v-if="role === 'start' || role === 'end'">
        <TimetableTime v-if="role === 'start'" v-bind="departure" size="lg" class="justify-end" />
        <TimetableTime v-else v-bind="arrival" size="lg" class="justify-end" />
      </template>
      <template v-else-if="hop">
        <TimetableTime v-bind="arrival" class="justify-end" />
      </template>
      <template v-else>
        <span class="flex items-baseline justify-end gap-1.5">
          <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t("timetable.time.arr") }}</span>
          <TimetableTime v-bind="arrival" class="justify-end" />
        </span>
        <span class="flex items-baseline justify-end gap-1.5">
          <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t("timetable.time.dep") }}</span>
          <TimetableTime v-bind="departure" :unknown="departure.unknown" class="justify-end" />
        </span>
      </template>
    </div>

    <TimetableRail
      :top="role === 'start' ? 'none' : reached ? 'done' : 'todo'"
      :bottom="role === 'end' ? 'none' : left ? 'done' : 'todo'"
      :node="hop ? 'hop' : role"
      :reached="reached"
      :carrier="carrierHere"
      :pulse="!!status?.pulse"
      :band="timetable.positionBand"
    />

    <div class="grid min-w-0 content-start gap-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="min-w-0 truncate" :class="hop ? 'text-sm' : 'font-headline text-lg leading-7 font-semibold'">{{ stop.name }}</span>
        <Badge v-if="role === 'layover'" variant="default"><LucideBed aria-hidden="true" />{{ $t("timetable.layover") }}</Badge>
        <Badge v-else-if="role === 'waypoint'" variant="outline"><LucideMilestone aria-hidden="true" />{{ $t("timetable.waypoint") }}</Badge>
        <Badge v-if="carrierHere" variant="solid"><LucideRocket aria-hidden="true" />{{ $t("timetable.carrier-here") }}</Badge>
        <span v-if="hop && stop.distance" class="hud-readout text-xs text-muted-foreground">{{ $tn(Math.round(stop.distance)) }} ly</span>
      </div>

      <!-- Where the carrier stands, when it is here -->
      <p v-if="status" class="flex items-center gap-1.5 text-sm" :class="status.tone">
        <span v-if="status.pulse" class="size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
        {{ status.text }}
      </p>

      <!-- A layover: how long it stays, and whether the delay eats into it -->
      <p v-if="role === 'layover'" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        <span v-if="stay !== null">{{ $t("timetable.stay", { duration: formatDuration(stay) }) }}</span>
        <span v-else-if="!stop.departAt">{{ $t("timetable.stay-open") }}</span>
        <span v-if="stop.noStay" class="font-semibold text-destructive">{{ $t("timetable.no-stay") }}</span>
        <span v-else-if="stop.shortened" class="font-semibold text-amber">{{ $t("timetable.stay-shortened") }}</span>
        <span v-if="stop.conflict && timetable.canEdit" class="text-amber">{{ $t("timetable.conflict") }}</span>
      </p>
      <p v-if="stop.note" class="flex items-start gap-1.5 text-xs text-muted-foreground">
        <LucideStickyNote class="mt-px size-3.5 shrink-0" aria-hidden="true" />
        <span class="min-w-0 break-words">{{ stop.note }}</span>
      </p>

      <!-- What the system offers, and for the owner the fuel -->
      <p v-if="facts.length || (stop.sighted && !hop)" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        <span v-for="fact in facts" :key="fact.key" class="flex items-center gap-1"><component :is="fact.icon" class="size-3.5" aria-hidden="true" />{{ fact.label }}</span>
      </p>
      <p v-if="stop.mustRestock" class="flex items-start gap-1.5 text-xs text-amber">
        <LucideFuel class="mt-px size-3.5 shrink-0" aria-hidden="true" />
        <span>{{ $t("timetable.restock-note", { amount: $tn(stop.restockAmount ?? 0) }) }}</span>
      </p>

      <div v-if="editable" class="flex flex-wrap gap-2 pt-0.5">
        <Button v-if="stop.layover" variant="tertiary" size="sm" class="h-7 px-0" @click="$emit('edit', stop)">
          <LucidePen />
          {{ $t("timetable.edit-layover") }}
        </Button>
        <Button v-else variant="tertiary" size="sm" class="h-7 px-0" @click="$emit('edit', stop)">
          <LucideBed />
          {{ $t("timetable.make-layover") }}
        </Button>
      </div>
    </div>
  </li>
</template>

<script lang="ts" setup>
import { LucideEye, LucideFuel, LucideGem, LucideSnowflake, LucideStore } from "@lucide/vue";
import type { Component } from "vue";

// One stop of the journey: the start, the end, a layover or waypoint, or (`hop`) a system in
// an opened section.
const props = defineProps<{
  timetable: Timetable;
  stop: TimetableStop;
  role: "start" | "end" | "layover" | "waypoint" | "hop";
  /** The day the times are read against: a time on another day shows its weekday. */
  day: string | null;
  /** Where the carrier stands, when that belongs on this row. */
  status: TimetableStatusLine | null;
}>();
defineEmits<{ edit: [stop: TimetableStop] }>();

const { $ts, $tn } = useI18n();

const hop = computed(() => props.role === "hop");
const position = computed(() => props.timetable.position);
const reached = computed(() => props.stop.position <= position.value.stop);
/** The carrier has left: a later stop is reached. */
const left = computed(() => position.value.stop > props.stop.position);
const carrierHere = computed(() => !props.timetable.done && position.value.stop === props.stop.position && !props.timetable.offRoute);
const last = computed(() => props.timetable.stops.length - 1);
const editable = computed(
  () => props.timetable.canEdit && props.timetable.status === "active" && props.stop.position > 0 && props.stop.position < last.value && props.stop.position >= props.timetable.firstEditable
);

function anchorName(times: TimetableTimes) {
  return times.anchor !== undefined ? (props.timetable.stops[times.anchor]?.name ?? "") : "";
}

const arrival = computed(() => ({
  planned: props.stop.planned.arrival,
  shown: shownArrival(props.stop),
  actual: !!props.stop.actual.arrival,
  delay: props.stop.arrivalDelay,
  band: props.stop.arrivalBand,
  unknown: props.stop.unknown && !props.stop.actual.arrival,
  offset: props.stop.planned.arrivalOffset ?? null,
  anchorName: anchorName(props.stop.planned),
  day: props.day,
}));

const departure = computed(() => ({
  planned: props.stop.planned.departure,
  shown: shownDeparture(props.stop),
  actual: !!props.stop.actual.departure,
  delay: props.stop.departureDelay,
  band: props.stop.departureBand,
  unknown: props.stop.unknown && !props.stop.actual.departure,
  offset: props.stop.planned.departureOffset ?? null,
  anchorName: anchorName(props.stop.planned),
  day: props.day,
}));

/** Seconds a layover lasts, as forecast (else planned). */
const stay = computed(() => {
  const arrives = shownArrival(props.stop) ?? props.stop.planned.arrival;
  const departs = shownDeparture(props.stop) ?? props.stop.planned.departure;
  if (arrives && departs) return Math.max(0, (new Date(departs).getTime() - new Date(arrives).getTime()) / 1000);
  const { arrivalOffset, departureOffset } = props.stop.planned;
  return arrivalOffset !== undefined && departureOffset !== undefined ? departureOffset - arrivalOffset : null;
});

const facts = computed(() => {
  const list: { key: string; icon: Component; label: string }[] = [];
  if (props.stop.icyRing) list.push({ key: "icy", icon: LucideSnowflake, label: $ts("timetable.icy-ring") });
  if (props.stop.pristine) list.push({ key: "pristine", icon: LucideGem, label: $ts("timetable.pristine") });
  if (props.stop.tritiumInMarket > 0) list.push({ key: "market", icon: LucideStore, label: $ts("timetable.tritium-market") });
  if (props.stop.fuelInTank !== undefined) list.push({ key: "tank", icon: LucideFuel, label: $ts("timetable.tank", { amount: $tn(props.stop.fuelInTank) }) });
  if (props.stop.sighted) list.push({ key: "sighted", icon: LucideEye, label: $ts("timetable.sighted") });
  return list;
});
</script>
