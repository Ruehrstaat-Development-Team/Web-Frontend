<template>
  <li class="flex items-center gap-3 text-sm">
    <span :class="cn('size-2.5 shrink-0', swatch)" aria-hidden="true" />
    <span class="min-w-0 flex-1 truncate text-muted-foreground"><slot /></span>
    <span class="hud-readout text-foreground">{{ $tn(value) }} {{ unit }}</span>
    <span class="hud-readout w-14 shrink-0 text-right text-xs text-muted-foreground">{{ total === undefined ? "" : $tn(total > 0 ? value / total : 0, PERCENT) }}</span>
  </li>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";

// One line of a bar's legend: its colour, what it is, how much, and its share of the whole
// (left out without a total).
withDefaults(defineProps<{ swatch: string; value: number; total?: number; unit?: string }>(), { unit: "t" });

const PERCENT: Intl.NumberFormatOptions = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 };
</script>
