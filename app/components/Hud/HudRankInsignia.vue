<template>
  <div :class="cn('flex shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm', sizes[size].box, props.class)" role="img" :aria-label="$ts(`ranks.${rank}`)">
    <svg v-if="rank !== 'none'" viewBox="0 0 256 256" :class="sizes[size].insignia" aria-hidden="true">
      <path v-for="(shape, index) in RANK_INSIGNIA[rank]" :key="index" :d="shape.d" :fill="`var(--insignia-${shape.tone})`" />
    </svg>
    <LucideMinus v-else :class="size === 'lg' ? 'size-6' : 'size-4'" aria-hidden="true" />
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Rank insignia in a chamfered box; commanders without a rank get a dash.
const props = withDefaults(defineProps<{ rank: SquadronRank; size?: "md" | "lg"; class?: HTMLAttributes["class"] }>(), { size: "md" });

const sizes = {
  md: { box: "size-12", insignia: "size-9" },
  lg: { box: "size-20", insignia: "size-16" },
};
</script>
