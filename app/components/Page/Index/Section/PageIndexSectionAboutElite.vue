<template>
  <section aria-labelledby="home-elite-title" class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
    <div class="min-w-0">
      <PageIndexSectionHeading id="home-elite-title" :label="$ts('elite.label')" code="ED" :title="$ts('elite.title')" />
      <div class="max-w-3xl space-y-4 text-muted-foreground">
        <p>{{ $t("elite.game") }}</p>
        <p>{{ $t("elite.carriers") }}</p>
      </div>
    </div>

    <HudPanel :title="$ts('elite.panel')" :icon="LucideRocket" chamfer rail>
      <div class="grid grid-cols-2 gap-6">
        <HudStat :label="$ts('elite.jump-range')" :value="$tn(500)" :unit="$ts('elite.unit-ly')" tone="highlight" />
        <HudStat :label="$ts('elite.capacity')" :value="$tn(25000)" unit="t" tone="highlight" />
      </div>
      <HudDivider class="my-5" />
      <p class="mb-3 text-xs font-medium text-muted-foreground">{{ $t("elite.services") }}</p>
      <ul class="flex flex-wrap gap-1.5">
        <li v-for="service in SERVICES" :key="service">
          <Badge variant="outline">{{ $t(`elite.service.${service}`) }}</Badge>
        </li>
      </ul>
    </HudPanel>
  </section>
</template>

<script lang="ts" setup>
import { LucideRocket } from "@lucide/vue";

// General facts about the game and fleet carriers, for visitors who don't play (yet).
const SERVICES = ["refuel", "repair", "rearm", "market", "outfitting", "shipyard", "cartographics", "black-market"] as const;
</script>
