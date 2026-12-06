<template>
  <section aria-labelledby="home-ranks-title">
    <PageIndexSectionHeading id="home-ranks-title" :label="$ts('chain.label')" code="RANKS" :title="$ts('chain.title')" :description="$ts('chain.description')">
      <i18n-link :to="{ name: 'commanders' }" :class="cn(buttonVariants({ variant: 'tertiary', size: 'sm' }), 'shrink-0 px-0')">{{ $t("chain.roster") }}</i18n-link>
    </PageIndexSectionHeading>

    <ol class="grid gap-2">
      <li v-for="(rank, index) in ladder" :key="rank.rank" :class="['flex items-center gap-4 bg-card p-4 sm:gap-6 sm:px-6', rank.rank === 'none' && 'opacity-70']">
        <span class="hud-readout w-6 shrink-0 text-xs text-muted-foreground" aria-hidden="true">{{ rank.rank === "none" ? "--" : String(index + 1).padStart(2, "0") }}</span>
        <HudRankInsignia :rank="rank.rank" />
        <span class="min-w-0 flex-1 truncate font-headline text-lg font-bold uppercase tracking-wide sm:flex-none sm:basis-48">{{ $t(`ranks.${rank.rank}`) }}</span>
        <div class="hidden h-1 flex-1 bg-muted sm:block" aria-hidden="true">
          <div class="h-full hud-gradient transition-[width] duration-500" :style="{ width: `${rank.share}%` }" />
        </div>
        <span class="hud-readout w-16 shrink-0 text-right text-2xl font-semibold text-highlight">
          <span class="sr-only">{{ $t("hero.commanders") }}:</span>
          {{ rank.count === null ? "—" : $tn(rank.count) }}
        </span>
      </li>
    </ol>
  </section>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

// The squadron's rank ladder with the number of commanders per rank (from the public roster).
const props = defineProps<{ groups: CommanderGroup[] | null }>();

const ladder = computed(() => {
  const counts = props.groups ? Object.fromEntries(props.groups.map((group) => [group.squadronRank, group.users.length])) : null;
  // The roster also lists commanders without a rank; show them last so the numbers add up.
  const ranks = SQUADRON_RANK_ORDER.filter((rank) => rank !== "none" || (counts?.none ?? 0) > 0);
  const max = Math.max(1, ...ranks.map((rank) => counts?.[rank] ?? 0));
  return ranks.map((rank) => {
    const count = counts ? (counts[rank] ?? 0) : null;
    return { rank, count, share: count === null ? 0 : (count / max) * 100 };
  });
});
</script>
