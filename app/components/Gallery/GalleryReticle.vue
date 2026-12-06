<template>
  <span
    :class="
      cn(
        'pointer-events-none absolute motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-out',
        locked ? 'opacity-100' : 'opacity-0 motion-safe:scale-[1.06] group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100',
        props.class
      )
    "
    :style="{ inset: `${inset}px` }"
    aria-hidden="true"
  >
    <span class="absolute top-0 left-0 size-3.5 border-t-2 border-l-2 border-highlight" />
    <span class="absolute top-0 right-0 size-3.5 border-t-2 border-r-2 border-highlight" />
    <span class="absolute bottom-0 left-0 size-3.5 border-b-2 border-l-2 border-highlight" />
    <span class="absolute right-0 bottom-0 size-3.5 border-r-2 border-b-2 border-highlight" />
  </span>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Camera-mode brackets: they close in on a screenshot on hover or focus (inside a `group`), or stay put with `locked`.
const props = withDefaults(defineProps<{ locked?: boolean; inset?: number; class?: HTMLAttributes["class"] }>(), { inset: 6 });
</script>
