<template>
  <section aria-labelledby="home-onboard-title">
    <PageIndexSectionHeading id="home-onboard-title" :label="$ts('onboard.label')" code="NAV" :title="$ts('onboard.title')" :description="$ts('onboard.description')" />
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <PageIndexFeatureCard
        to="carrier"
        :icon="LucideRocket"
        code="FC"
        :title="$ts('onboard.carrier-title')"
        :description="$ts('onboard.carrier-description')"
        :stat="carriers"
        :stat-label="$ts('hero.carriers')"
        large
        class="sm:col-span-2 lg:row-span-2"
      />
      <PageIndexFeatureCard
        to="commanders"
        :icon="LucideUsers"
        code="CMDR"
        :title="$ts('onboard.commanders-title')"
        :description="$ts('onboard.commanders-description')"
        :stat="commanders"
        :stat-label="$ts('hero.commanders')"
        class="sm:col-span-2"
      />
      <PageIndexFeatureCard
        to="information"
        :icon="LucideDatabase"
        code="DB"
        :title="$ts('onboard.information-title')"
        :description="$ts('onboard.information-description')"
        :stat="documents"
        :stat-label="$ts('onboard.documents')"
      />
      <PageIndexFeatureCard
        to="gallery"
        :icon="LucideImages"
        code="GAL"
        :title="$ts('onboard.gallery-title')"
        :description="$ts('onboard.gallery-description')"
        :stat="images"
        :stat-more="moreImages"
        :stat-label="$ts('onboard.images')"
      />
    </div>
  </section>
</template>

<script lang="ts" setup>
import { LucideDatabase, LucideImages, LucideRocket, LucideUsers } from "@lucide/vue";

// "What's on board": one tile per area of the site, with live counts where the API has them.
defineProps<{ carriers: number | null; commanders: number | null; documents: number | null; images: number | null; moreImages?: boolean }>();
</script>
