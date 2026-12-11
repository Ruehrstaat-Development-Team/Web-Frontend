<template>
  <li class="grid grid-cols-[5rem_1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[7rem_2rem_minmax(0,1fr)] sm:gap-x-3">
    <span />
    <TimetableRail :fill="section.progress" :carrier="section.carrierHere && !timetable.offRoute" :pulse="!!status?.pulse" :band="timetable.positionBand" />
    <div class="grid min-w-0 gap-1.5 py-3">
      <component
        :is="section.between.length ? 'button' : 'div'"
        :type="section.between.length ? 'button' : undefined"
        class="flex w-fit max-w-full items-center gap-2 text-left text-sm text-muted-foreground"
        :class="section.between.length && 'hover:text-foreground focus-visible:text-foreground focus-visible:outline-none'"
        :aria-expanded="section.between.length ? open : undefined"
        @click="section.between.length && $emit('toggle')"
      >
        <LucideChevronRight v-if="section.between.length" class="size-4 shrink-0 transition-transform motion-reduce:transition-none" :class="open && 'rotate-90'" aria-hidden="true" />
        <span class="min-w-0">
          {{ $tc("timetable.section.jumps", section.hops.length) }} · <span class="hud-readout">{{ $tn(Math.round(section.distance)) }} ly</span>
          <template v-if="duration !== null"> · ≈ {{ formatDuration(duration) }}</template>
          <template v-if="section.between.length">
            · <span class="underline decoration-dotted underline-offset-4">{{ open ? $t("timetable.section.hide") : $tc("timetable.section.show", section.between.length) }}</span>
          </template>
        </span>
      </component>

      <!-- The carrier somewhere in here -->
      <p v-if="status" class="flex items-start gap-1.5 text-sm" :class="status.tone">
        <span v-if="status.pulse" class="mt-1.5 size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
        <span>
          <template v-if="at">{{ $t("timetable.section.at", { system: at }) }} · </template>
          {{ status.text }}
        </span>
      </p>
    </div>
  </li>
</template>

<script lang="ts" setup>
// The jumps between two stops the journey shows, folded: how many, how far, how long, and
// where the carrier is when it is in there.
const props = defineProps<{
  timetable: Timetable;
  section: JourneySection;
  open: boolean;
  status: TimetableStatusLine | null;
}>();
defineEmits<{ toggle: [] }>();

const duration = computed(() => sectionDuration(props.section, props.timetable.stops));
/** The system the carrier waits at, when that is one of those folded away. */
const at = computed(() => {
  const stop = props.timetable.position.stop;
  return stop > props.section.from && stop < props.section.to ? (props.timetable.stops[stop]?.name ?? "") : "";
});
</script>
