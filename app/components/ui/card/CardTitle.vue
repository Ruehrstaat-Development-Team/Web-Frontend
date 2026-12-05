<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <h3 :class="cn('font-headline text-lg font-semibold uppercase leading-tight tracking-[0.08em]', props.class)">
    <slot />
  </h3>
</template>
