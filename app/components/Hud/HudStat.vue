<template>
  <div :class="cn('flex min-w-0 flex-col gap-1.5', align === 'end' && 'items-end text-right', props.class)">
    <span class="hud-label truncate text-muted-foreground">{{ label }}</span>
    <span class="flex items-baseline gap-1.5">
      <span :class="cn('hud-readout font-semibold leading-none', sizeClass, toneClass)">
        <slot>{{ value ?? "—" }}</slot>
      </span>
      <span v-if="unit" class="hud-readout text-xs font-medium text-muted-foreground">{{ unit }}</span>
    </span>
    <span v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</span>
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Label + monospace value readout ("ACTIVE ORDERS  14").
const props = withDefaults(
  defineProps<{
    label: string;
    value?: string | number | null;
    unit?: string;
    hint?: string;
    size?: "sm" | "md" | "lg";
    tone?: "default" | "highlight" | "success" | "warning" | "destructive";
    align?: "start" | "end";
    class?: HTMLAttributes["class"];
  }>(),
  { size: "md", tone: "default", align: "start" }
);

const sizeClass = computed(() => ({ sm: "text-base", md: "text-2xl", lg: "text-4xl" })[props.size]);
const toneClass = computed(
  () =>
    ({
      default: "text-foreground",
      highlight: "text-highlight",
      success: "text-success",
      warning: "text-warning",
      destructive: "text-destructive",
    })[props.tone]
);
</script>
