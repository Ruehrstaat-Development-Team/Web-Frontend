<template>
  <div :class="cn('flex shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm', sizes[size], props.class)" role="img" :aria-label="$ts(`ranks.${rank}`)">
    <div v-if="level > 0" class="flex flex-col items-center" :class="size === 'lg' ? '-space-y-3' : '-space-y-2.5'">
      <LucideChevronUp v-for="n in level" :key="n" :class="size === 'lg' ? 'size-6' : 'size-4'" :stroke-width="2.5" aria-hidden="true" />
    </div>
    <LucideMinus v-else :class="size === 'lg' ? 'size-6' : 'size-4'" aria-hidden="true" />
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Placeholder insignia until the API offers commander portraits: one chevron per rank step.
const props = withDefaults(defineProps<{ rank: SquadronRank; size?: "md" | "lg"; class?: HTMLAttributes["class"] }>(), { size: "md" });

const sizes = { md: "size-12", lg: "size-20" };
const ranked: SquadronRank[] = SQUADRON_RANK_ORDER.filter((rank) => rank !== "none");
const level = computed(() => {
  const index = ranked.indexOf(props.rank);
  return index === -1 ? 0 : ranked.length - index;
});
</script>
