<template>
  <component :is="glyphs[category] ?? LucideRocket" />
</template>

<script lang="ts" setup>
import { LucidePackage, LucideRocket, LucideShield, LucideWrench } from "@lucide/vue";

// Category icon of a carrier. Attributes (class, stroke-width) pass through to the icon.
defineProps<{ category: CarrierCategory }>();

const glyphs: Record<CarrierCategory, typeof LucideRocket> = { flagship: LucideShield, freighter: LucidePackage, supportvessel: LucideWrench, other: LucideRocket };
</script>
