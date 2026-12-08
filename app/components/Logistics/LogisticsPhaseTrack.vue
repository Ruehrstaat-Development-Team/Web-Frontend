<template>
  <div class="grid gap-3">
    <ol class="grid gap-0 @3xl/main:flex @3xl/main:items-start" :aria-label="$ts('logistics.phase.track')">
      <li
        v-for="(phase, index) in operation.phases"
        :key="phase"
        class="relative flex gap-3 pb-4 last:pb-0 @3xl/main:flex-1 @3xl/main:flex-col @3xl/main:gap-2 @3xl/main:pr-3 @3xl/main:pb-0"
        :aria-current="phase === operation.phase ? 'step' : undefined"
      >
        <!-- The line to the next step: down on narrow screens, right on wide ones. -->
        <span
          v-if="index < operation.phases.length - 1"
          class="absolute top-5 bottom-0 left-[0.5625rem] w-px @3xl/main:top-[0.5625rem] @3xl/main:right-0 @3xl/main:bottom-auto @3xl/main:left-6 @3xl/main:h-px @3xl/main:w-auto"
          :class="index < current ? 'bg-primary' : 'bg-border'"
          aria-hidden="true"
        />
        <component :is="stepIcon(index)" class="relative size-[1.125rem] shrink-0" :class="stepTone(index)" aria-hidden="true" />
        <div class="grid min-w-0 gap-0.5">
          <span class="text-sm" :class="index === current ? 'font-semibold text-foreground' : index < current ? 'text-foreground' : 'text-muted-foreground'">
            {{ $t(phaseKey(operation.type, phase)) }}
            <span class="sr-only">{{ $t(index < current ? "logistics.phase.state-done" : index === current ? "logistics.phase.state-current" : "logistics.phase.state-next") }}</span>
          </span>
          <span v-if="index <= current && times[phase]" class="text-xs text-muted-foreground" :title="fullTime(times[phase]!.at)">
            {{ shortTime(times[phase]!.at) }}<template v-if="times[phase]!.by"> · {{ times[phase]!.by!.cmdrName }}</template>
          </span>
          <Button
            v-if="index === current + 1 && operation.canMovePhase && operation.status === 'active'"
            variant="secondary"
            size="sm"
            class="mt-1 justify-self-start"
            :disabled="busy"
            @click="emit('move', phase)"
          >
            <LucideArrowRight />
            {{ $t("logistics.phase.start", { phase: $ts(phaseKey(operation.type, phase)) }) }}
          </Button>
        </div>
      </li>
    </ol>

    <p v-if="windowText" class="flex items-center gap-2 text-xs" :class="windowText.tone">
      <LucideTimer class="size-3.5 shrink-0" aria-hidden="true" />
      {{ windowText.text }}
    </p>
  </div>
</template>

<script lang="ts" setup>
import { LucideCircle, LucideCircleCheck, LucideCircleDot } from "@lucide/vue";

// Where the operation stands: its phases in order, when each began and who moved it there, and a
// button for the next one when the viewer may move it. Vertical on narrow screens.
const props = defineProps<{
  operation: Pick<LogisticsOperation, "type" | "phase" | "phases" | "history" | "status" | "canMovePhase" | "windowStart" | "windowEnd">;
  busy?: boolean;
}>();
const emit = defineEmits<{ move: [phase: OperationPhase] }>();

const { $ts } = useI18n();
const { fullTime, shortTime, relativeTime, isPast } = useTimeFormat();

const current = computed(() => props.operation.phases.indexOf(props.operation.phase));
const times = computed(() => phaseTimes(props.operation.history));

function stepIcon(index: number) {
  if (index < current.value || (index === current.value && props.operation.phase === "done")) return LucideCircleCheck;
  return index === current.value ? LucideCircleDot : LucideCircle;
}

function stepTone(index: number) {
  if (index < current.value) return "text-primary";
  if (index === current.value) return props.operation.phase === "done" ? "text-success" : "text-highlight";
  return "text-muted-foreground";
}

/** "Starts in 5 hours", "ends in 31 hours" or "ended 2 days ago" for event windows and goal deadlines. */
const windowText = computed(() => {
  const { windowStart, windowEnd, phase } = props.operation;
  if (phase === "done") return null;
  if (windowStart && !isPast(windowStart)) return { text: $ts("logistics.window.starts", { time: relativeTime(windowStart), at: fullTime(windowStart) }), tone: "text-muted-foreground" };
  if (windowEnd && !isPast(windowEnd)) return { text: $ts("logistics.window.ends", { time: relativeTime(windowEnd), at: fullTime(windowEnd) }), tone: "text-highlight" };
  if (windowEnd) return { text: $ts("logistics.window.ended", { time: relativeTime(windowEnd) }), tone: "text-amber" };
  return null;
});
</script>
