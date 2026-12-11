<template>
  <div ref="root" class="relative">
    <!-- One line from the start to the end, filled as far as the carrier got -->
    <template v-if="line">
      <span class="pointer-events-none absolute w-0.5 -translate-x-1/2 bg-border" :style="{ left: `${line.x}px`, top: `${line.top}px`, height: `${line.bottom - line.top}px` }" aria-hidden="true" />
      <!-- Each jump made as late as it departed -->
      <span
        v-for="(piece, index) in line.pieces"
        :key="index"
        class="pointer-events-none absolute w-0.5 -translate-x-1/2"
        :class="DELAY_LINE[piece.band]"
        :style="{ left: `${line.x}px`, top: `${piece.top}px`, height: `${piece.bottom - piece.top}px` }"
        aria-hidden="true"
      />
      <!-- A plotted jump: the stretch it covers, swept from top to bottom -->
      <span
        v-if="line.jump > line.fill"
        class="pointer-events-none absolute w-0.5 -translate-x-1/2 overflow-hidden"
        :style="{ left: `${line.x}px`, top: `${line.fill}px`, height: `${line.jump - line.fill}px` }"
        aria-hidden="true"
      >
        <span class="absolute inset-0 opacity-30 motion-reduce:opacity-60" :class="DELAY_LINE[line.jumpBand]" />
        <span class="journey-sweep absolute inset-0 motion-reduce:hidden" :class="DELAY_LINE[line.jumpBand]" />
      </span>
    </template>

    <ol class="grid" :aria-label="$ts('timetable.journey')">
      <template v-for="row in rows" :key="row.key">
        <li v-if="row.kind === 'day'" :class="JOURNEY_GRID">
          <span class="hud-label pt-3 pb-1 text-right text-[0.6875rem] text-muted-foreground">{{ row.label }}</span>
          <span />
          <span class="mt-[1.125rem] h-px self-start bg-border" aria-hidden="true" />
        </li>
        <TimetableSection v-else-if="row.kind === 'section'" :section="row.section" :open="openSections.has(row.section.from)" @toggle="toggle(row.section.from)" />
        <TimetableStopRow v-else :timetable="timetable" :stop="row.stop" :role="row.role" :day="row.day" @edit="$emit('edit', $event)" />
      </template>
    </ol>
  </div>
</template>

<script lang="ts" setup>
import { useResizeObserver } from "@vueuse/core";

// The journey as a railway timetable shows it: a line from the start to the end with the
// layovers and waypoints on it; the jumps between fold into sections that open to list their
// systems. Each new day starts with a date line. The line is drawn once over the rows, from
// where their stops sit, so it runs unbroken and fills by jumps: two of ten jumps made fill a
// fifth of the stretch.
const props = defineProps<{ timetable: Timetable; expanded: boolean }>();
defineEmits<{ edit: [stop: TimetableStop] }>();

type Row =
  | { kind: "day"; key: string; label: string }
  | { kind: "section"; key: string; section: JourneySection }
  | { kind: "stop"; key: string; stop: TimetableStop; role: "start" | "end" | "layover" | "waypoint" | "hop"; day: string | null };

const { dayName, sameDay } = useTimeFormat();

const parts = computed(() => journeyParts(props.timetable.stops));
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

/** The time a row's day is read from: when the carrier leaves there (gets there, at the end). */
function rowTime(stop: TimetableStop, end: boolean) {
  return end ? (stop.planned.arrival ?? shownArrival(stop)) : (stop.planned.departure ?? shownDeparture(stop) ?? stop.planned.arrival);
}

const rows = computed(() => {
  const list: Row[] = [];
  let day: string | null = null;
  function addStop(stop: TimetableStop, role: "start" | "end" | "layover" | "waypoint" | "hop", key: string) {
    // A layover's day is the day it arrives: its departure shows its own weekday.
    const time = role === "layover" ? (stop.planned.arrival ?? shownArrival(stop)) : rowTime(stop, role === "end");
    if (time && (!day || !sameDay(day, time))) {
      day = time;
      list.push({ kind: "day", key: `day-${key}`, label: dayName(time) });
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

// Where the stops sit, measured from the rows.
const root = ref<HTMLElement | null>(null);
const nodes = ref<{ position: number; y: number }[]>([]);
const lineX = ref(0);

function measure() {
  const element = root.value;
  if (!element) return;
  const box = element.getBoundingClientRect();
  const found: { position: number; y: number }[] = [];
  for (const node of element.querySelectorAll<HTMLElement>("[data-node]")) {
    const rect = node.getBoundingClientRect();
    found.push({ position: Number(node.dataset.node), y: rect.top + rect.height / 2 - box.top });
    lineX.value = rect.left + rect.width / 2 - box.left;
  }
  nodes.value = found;
}

useResizeObserver(root, measure);
onMounted(measure);
watch(rows, () => nextTick(measure));

/** The height on the line of a point between stops: 2.5 is halfway from the 2nd to the 3rd. */
function heightAt(at: number) {
  const list = nodes.value;
  const first = list[0];
  if (!first || at <= first.position) return first?.y ?? 0;
  for (let index = 1; index < list.length; index++) {
    const from = list[index - 1]!;
    const to = list[index]!;
    if (at <= to.position) return from.y + ((at - from.position) / Math.max(to.position - from.position, 1)) * (to.y - from.y);
  }
  return list[list.length - 1]!.y;
}

const line = computed(() => {
  const list = nodes.value;
  if (list.length < 2) return null;
  const { position, done, offRoute, stops } = props.timetable;
  const reached = done ? stops.length - 1 : position.stop;

  // The jumps made, each in the colour of its departure; jumps alike run together.
  const pieces: { top: number; bottom: number; band: DelayBand }[] = [];
  for (let from = 0; from < reached; from++) {
    const band = stops[from]?.departureBand ?? "";
    const top = heightAt(from);
    const bottom = heightAt(from + 1);
    const previous = pieces[pieces.length - 1];
    if (previous && previous.band === band) previous.bottom = bottom;
    else pieces.push({ top, bottom, band });
  }

  const fill = heightAt(reached);
  const jumping = !done && !offRoute && position.pending !== null;
  return {
    x: lineX.value,
    top: list[0]!.y,
    bottom: list[list.length - 1]!.y,
    pieces,
    fill,
    jump: jumping ? heightAt(position.pending!) : fill,
    jumpBand: stops[reached]?.departureBand ?? "",
  };
});
</script>

<style scoped>
/* The plotted jump: the line runs down its stretch, fades, and runs again. */
.journey-sweep {
  transform-origin: top;
  animation: journey-sweep 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes journey-sweep {
  0% {
    transform: scaleY(0);
    opacity: 1;
  }
  70% {
    transform: scaleY(1);
    opacity: 1;
  }
  100% {
    transform: scaleY(1);
    opacity: 0;
  }
}
</style>
