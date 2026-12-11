<template>
  <HudPanel :title="$ts('logistics-goal.title')" :icon="LucideTrophy">
    <div v-if="goal" class="grid gap-5">
      <div class="grid gap-0.5">
        <p class="font-medium">{{ goal.title }}</p>
        <p class="text-xs text-muted-foreground">
          {{ [goal.station, goal.system].filter(Boolean).join(" · ") }}
          <template v-if="!goal.complete && goal.expiry"> · {{ $t(isPast(goal.expiry) ? "logistics.goal.ended" : "logistics.goal.ends", { time: relativeTime(goal.expiry) }) }} </template>
        </p>
      </div>

      <!-- Tiers: one segment each, filled up to the tier reached -->
      <div v-if="tiers" class="grid gap-1.5">
        <div class="flex items-baseline justify-between gap-3 text-xs">
          <span class="hud-label text-muted-foreground">{{ $t("logistics-goal.tier") }}</span>
          <span class="hud-readout text-highlight">{{ $t("logistics-goal.tier-of", { reached: tiers.reached, top: tiers.top }) }}</span>
        </div>
        <div class="flex gap-1" role="img" :aria-label="$ts('logistics-goal.tier-of', { reached: tiers.reached, top: tiers.top })">
          <span v-for="n in tiers.top" :key="n" class="h-2 flex-1" :class="n <= tiers.reached ? 'bg-primary' : 'bg-muted'" />
        </div>
      </div>
      <p v-else-if="goal.tierReached" class="hud-readout text-sm text-highlight">{{ goal.tierReached }}</p>

      <div class="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        <HudStat :label="$ts('logistics-goal.total')">{{ $tn(goal.total) }}</HudStat>
        <HudStat :label="$ts('logistics-goal.contributors')">{{ $tn(goal.contributors) }}</HudStat>
        <HudStat :label="$ts('logistics-goal.squadron')">{{ $tn(squadron) }}</HudStat>
      </div>

      <HudAlert v-if="goal.complete" variant="success">{{ $t("logistics-goal.complete") }}</HudAlert>
      <p class="text-xs text-muted-foreground">{{ $t("logistics-goal.seen", { time: relativeTime(goal.seenAt) }) }}</p>
    </div>
    <p v-else class="text-sm text-muted-foreground">
      {{ operation.station ? $t("logistics-goal.unlinked", { station: operation.station }) : $t("logistics-goal.unlinked-no-station") }}
    </p>
  </HudPanel>
</template>

<script lang="ts" setup>
// A community goal operation's goal as members' desktop apps report it: the tiers, everyone's
// total and the squadron's part. The game names neither the goal's commodities nor its
// station's market, so the goal is linked by its station's name or picked when creating.
import { LucideTrophy } from "@lucide/vue";

const props = defineProps<{ operation: Pick<LogisticsOperation, "goal" | "station" | "participants"> }>();

const { relativeTime, isPast } = useTimeFormat();

const goal = computed(() => props.operation.goal);

/** "Tier 3" of "Tier 5" as numbers, when both are numbered. */
const tiers = computed(() => {
  const top = Number(/\d+/.exec(goal.value?.topTier ?? "")?.[0]);
  const reached = Number(/\d+/.exec(goal.value?.tierReached ?? "")?.[0] ?? 0);
  if (!Number.isInteger(top) || top < 1 || top > 20 || !Number.isInteger(reached)) return null;
  return { top, reached: Math.min(reached, top) };
});

/** What the participants contributed, as their apps reported it. */
const squadron = computed(() => props.operation.participants.reduce((sum, participant) => sum + (participant.goal?.contribution ?? 0), 0));
</script>
