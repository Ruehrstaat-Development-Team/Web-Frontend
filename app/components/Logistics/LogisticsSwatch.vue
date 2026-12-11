<template>
  <span :class="cn('inline-block size-2.5 shrink-0', LAYER_CLASS[layer], props.class)" aria-hidden="true" />
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// The colour key of one bar layer, for legends and next to the numbers it stands for.
const props = defineProps<{ layer: "delivered" | "carriers" | "ships" | "required"; class?: HTMLAttributes["class"] }>();

const LAYER_CLASS = {
  delivered: "bg-chart-1",
  carriers: "bg-chart-2",
  ships: "chart-2-hatch",
  required: "border border-input bg-muted",
} as const;
</script>
