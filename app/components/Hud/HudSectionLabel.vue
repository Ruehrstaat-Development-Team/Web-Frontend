<template>
  <component :is="as" :class="cn('hud-label flex items-center gap-2 text-highlight', props.class)">
    <span class="h-2.5 w-0.5 shrink-0 bg-primary" aria-hidden="true" />
    <span class="truncate"><slot /></span>
    <span v-if="code" class="hud-readout shrink-0 text-[0.6875rem] font-medium tracking-normal normal-case text-muted-foreground">· {{ code }}</span>
  </component>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Small section kicker above major titles; optional `code` shows real metadata (e.g. callsign or count).
const props = withDefaults(
  defineProps<{
    code?: string;
    as?: string;
    class?: HTMLAttributes["class"];
  }>(),
  { as: "p" }
);
</script>
