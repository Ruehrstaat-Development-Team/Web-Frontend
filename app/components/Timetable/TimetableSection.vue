<template>
  <li :class="JOURNEY_GRID">
    <span />
    <span />
    <div class="min-w-0 py-3">
      <button
        v-if="section.between.length"
        type="button"
        class="flex w-fit max-w-full items-center gap-1.5 text-left text-sm text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
        :aria-expanded="open"
        @click="$emit('toggle')"
      >
        <LucideChevronRight class="size-4 shrink-0 transition-transform motion-reduce:transition-none" :class="open && 'rotate-90'" aria-hidden="true" />
        <span class="min-w-0"
          >{{ jumpsText }} · <span class="hud-readout">{{ distanceText }}</span></span
        >
      </button>
      <p v-else class="pl-5.5 text-sm text-muted-foreground">
        {{ jumpsText }} · <span class="hud-readout">{{ distanceText }}</span>
      </p>
    </div>
  </li>
</template>

<script lang="ts" setup>
// The jumps between two stops the journey shows, folded: how many and how far. Open, the
// systems follow as rows; how far the carrier got shows on the line.
const props = defineProps<{ section: JourneySection; open: boolean }>();
defineEmits<{ toggle: [] }>();

const { $tc, $tn } = useI18n();

const jumpsText = computed(() => $tc("timetable.section.jumps", props.section.hops.length));
const distanceText = computed(() => `${$tn(Math.round(props.section.distance))} ly`);
</script>
