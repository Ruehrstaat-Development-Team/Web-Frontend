<template>
  <component :is="as" :class="cn('hud-label flex items-center gap-2 text-highlight', props.class)">
    <span class="size-1.5 shrink-0 bg-primary" aria-hidden="true" />
    <span class="truncate"><slot /></span>
    <span v-if="code" class="shrink-0 text-muted-foreground/70">// {{ code }}</span>
  </component>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// "■ OPERATIONAL COMMAND // 01" — small section kicker above titles.
const props = withDefaults(
  defineProps<{
    code?: string;
    as?: string;
    class?: HTMLAttributes["class"];
  }>(),
  { as: "p" }
);
</script>
