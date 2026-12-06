<template>
  <article class="relative flex h-full items-center gap-4 bg-card p-4 pr-5 hud-chamfer">
    <span v-if="leader" class="absolute inset-y-0 left-0 w-0.5 bg-primary" aria-hidden="true" />
    <!-- Insignia until the API offers commander portraits -->
    <HudRankInsignia :rank="commander.squadronRank" />
    <div class="min-w-0 flex-1 space-y-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <Badge :variant="leader ? 'solid' : 'default'">{{ $t(`ranks.${commander.squadronRank}`) }}</Badge>
        <Badge v-if="self" variant="outline">{{ $t("commander.you") }}</Badge>
      </div>
      <h3 :class="['font-headline text-base leading-tight font-bold tracking-tight break-words uppercase', self && 'text-highlight']">{{ commander.cmdrName }}</h3>
    </div>
  </article>
</template>

<script lang="ts" setup>
// Roster dossier card. `leader` marks the top rank on the roster, `self` the signed-in commander.
defineProps<{ commander: CommanderSummary; leader?: boolean; self?: boolean }>();
</script>
