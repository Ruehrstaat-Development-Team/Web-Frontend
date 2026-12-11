<template>
  <ol class="grid" :aria-label="$ts('timetable.journey')">
    <template v-for="row in rows" :key="row.key">
      <li v-if="row.kind === 'day'" class="grid grid-cols-[5rem_1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[7rem_2rem_minmax(0,1fr)] sm:gap-x-3">
        <span class="hud-label pt-3 pb-1 text-right text-[0.6875rem] text-muted-foreground">{{ row.label }}</span>
        <TimetableRail v-if="row.line" :top="row.passed ? 'done' : 'todo'" :bottom="row.passed ? 'done' : 'todo'" node="none" :band="timetable.positionBand" />
        <span v-else />
        <span class="mt-[1.125rem] h-px self-start bg-border" aria-hidden="true" />
      </li>
      <TimetableSection
        v-else-if="row.kind === 'section'"
        :timetable="timetable"
        :section="row.section"
        :open="openSections.has(row.section.from)"
        :status="statusAt === row.key ? status : null"
        @toggle="toggle(row.section.from)"
      />
      <TimetableStopRow v-else :timetable="timetable" :stop="row.stop" :role="row.role" :day="row.day" :status="statusAt === row.key ? status : null" @edit="$emit('edit', $event)" />
    </template>
  </ol>
</template>

<script lang="ts" setup>
// The journey as a railway timetable shows it: a line from the start to the end with the
// layovers and waypoints on it; the jumps between fold into sections that open to list their
// systems. Each new day starts with a date line.
const props = defineProps<{ timetable: Timetable; expanded: boolean }>();
defineEmits<{ edit: [stop: TimetableStop] }>();

type Row =
  | { kind: "day"; key: string; label: string; passed: boolean; line: boolean }
  | { kind: "section"; key: string; section: JourneySection }
  | { kind: "stop"; key: string; stop: TimetableStop; role: "start" | "end" | "layover" | "waypoint" | "hop"; day: string | null };

const { $ts } = useI18n();
const { dayName, sameDay } = useTimeFormat();
const { carrierStatus } = useTimetableText();

const parts = computed(() => journeyParts(props.timetable));
const openSections = ref(new Set<number>());

watch(
  () => props.expanded,
  (expanded) => {
    openSections.value = new Set(expanded ? parts.value.flatMap((part) => (part.kind === "section" && part.between.length ? [part.from] : [])) : []);
  },
  { immediate: true }
);

function toggle(from: number) {
  const next = new Set(openSections.value);
  if (next.has(from)) next.delete(from);
  else next.add(from);
  openSections.value = next;
}

/** The time a row's day is read from: when the carrier gets there (leaves, at the start). */
function rowTime(stop: TimetableStop, start: boolean) {
  return start ? (stop.planned.departure ?? shownDeparture(stop)) : (stop.planned.arrival ?? shownArrival(stop));
}

const rows = computed(() => {
  const list: Row[] = [];
  const reached = props.timetable.position.stop;
  let day: string | null = null;
  function addStop(stop: TimetableStop, role: "start" | "end" | "layover" | "waypoint" | "hop", key: string) {
    const time = rowTime(stop, role === "start");
    if (time && (!day || !sameDay(day, time))) {
      day = time;
      list.push({ kind: "day", key: `day-${key}`, label: dayName(time), passed: stop.position <= reached, line: role !== "start" });
    }
    list.push({ kind: "stop", key, stop, role, day });
  }
  for (const part of parts.value) {
    if (part.kind === "stop") {
      addStop(part.stop, part.role, `stop-${part.stop.position}`);
      continue;
    }
    list.push({ kind: "section", key: `section-${part.from}`, section: part });
    if (openSections.value.has(part.from)) for (const stop of part.between) addStop(stop, "hop", `hop-${stop.position}`);
  }
  return list;
});

const status = computed(() => carrierStatus(props.timetable));

/** The row the carrier's status line goes on: its stop, or the section it is in (or jumping within). */
const statusAt = computed(() => {
  const { position, done, stops } = props.timetable;
  if (!status.value) return null;
  if (done) return `stop-${stops.length - 1}`;
  const target = position.pending ?? null;
  for (const part of parts.value) {
    if (part.kind === "stop") {
      if (target === null && part.stop.position === position.stop) return `stop-${part.stop.position}`;
    } else if (target !== null ? target > part.from && target <= part.to : position.stop > part.from && position.stop < part.to) {
      return `section-${part.from}`;
    }
  }
  return null;
});
</script>
