<template>
  <span :class="cn('inline-grid shrink-0 place-items-center hud-chamfer-sm', SIZE[size], tone, props.class)" aria-hidden="true">
    <component :is="phaseIcon(type, phase)" :class="ICON_SIZE[size]" />
  </span>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// A phase as a chamfered tile with its icon: tinted once passed, solid yellow while current
// (green when the operation is done), muted while still ahead. The list and the phase track share it.
const props = withDefaults(
  defineProps<{
    type: OperationType;
    phase: OperationPhase;
    state?: "passed" | "current" | "ahead";
    size?: "sm" | "md";
    class?: HTMLAttributes["class"];
  }>(),
  { state: "current", size: "md" }
);

const SIZE = { sm: "size-5", md: "size-8" } as const;
const ICON_SIZE = { sm: "size-3", md: "size-4" } as const;

const tone = computed(() => {
  if (props.state === "passed") return "bg-primary/16 text-highlight";
  if (props.state === "ahead") return "bg-muted text-muted-foreground";
  return props.phase === "done" ? "bg-success text-background" : "bg-primary text-primary-foreground";
});
</script>
