<template>
  <div class="relative" aria-hidden="true">
    <!-- A stretch the carrier has passed is filled; a section fills as far as it got -->
    <template v-if="fill !== undefined">
      <span class="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-border" />
      <span class="absolute top-0 left-1/2 w-0.5 -translate-x-1/2" :class="DELAY_FILL[band]" :style="{ height: `${fill * 100}%` }" />
      <span
        v-if="carrier"
        class="absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 bg-primary ring-4 ring-primary/25"
        :class="pulse && 'motion-safe:animate-pulse'"
        :style="{ top: `${Math.min(Math.max(fill, 0.08), 0.92) * 100}%` }"
      />
    </template>
    <template v-else>
      <span v-if="top !== 'none'" class="absolute top-0 left-1/2 h-5 w-0.5 -translate-x-1/2" :class="line(top)" />
      <span v-if="bottom !== 'none'" class="absolute top-5 bottom-0 left-1/2 w-0.5 -translate-x-1/2" :class="line(bottom)" />
      <span
        v-if="node !== 'none'"
        class="absolute top-5 left-1/2 -translate-x-1/2 -translate-y-1/2"
        :class="[nodeClass, carrier && 'ring-4 ring-primary/25', carrier && pulse && 'motion-safe:animate-pulse']"
      />
    </template>
  </div>
</template>

<script lang="ts" setup>
// The timetable's line: a node per stop, filled where the carrier has been.
const props = withDefaults(
  defineProps<{
    top?: "done" | "todo" | "none";
    bottom?: "done" | "todo" | "none";
    node?: "start" | "end" | "layover" | "waypoint" | "hop" | "none";
    reached?: boolean;
    carrier?: boolean;
    pulse?: boolean;
    /** A section: how much of it the carrier has passed. */
    fill?: number;
    band?: DelayBand;
  }>(),
  { top: "todo", bottom: "todo", node: "hop", band: "" }
);

function line(state: "done" | "todo") {
  return state === "done" ? DELAY_FILL[props.band] : "bg-border";
}

const nodeClass = computed(() => {
  const filled = props.reached ? "border-primary bg-primary" : "border-foreground bg-card";
  switch (props.node) {
    case "start":
    case "end":
      return ["size-3.5 border-2", filled];
    case "layover":
      return ["size-3 rotate-45 border-2", filled];
    case "waypoint":
      return ["size-2.5 border-2", filled];
    default:
      return ["size-2 border", props.reached ? "border-primary bg-primary" : "border-muted-foreground bg-card"];
  }
});
</script>
