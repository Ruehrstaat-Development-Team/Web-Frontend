<template>
  <PageIndexHero :carriers="carrierCount" :commanders="commanderCount" />
  <PageContent class="grid gap-16 pt-12 pb-20">
    <PageIndexSectionGeneralInformation :carriers="carrierCount" :commanders="commanderCount" :documents="documentCount" :images="imageCount" :more-images="moreImages" />
    <PageIndexSectionAboutUs :groups="commanderGroups" />
    <PageIndexSectionAboutElite />
  </PageContent>
</template>

<script lang="ts" setup>
const { $api } = useNuxtApp();
const { $ts } = useI18n();

useHead({
  title: "Ruehrstaat Squadron",
  meta: [{ name: "description", content: () => $ts("meta-description") }],
});

// Public endpoints, so the counts also show for visitors. Failures just leave "—".
const { data: carriers } = useAsyncData("home-carriers", () => carrierRepository($api).getPublicCarriers(), { lazy: true, default: () => null });
const { data: commanderGroups } = useAsyncData("home-commanders", () => userRepository($api).getCommanders(), { lazy: true, default: () => null });

// Public documents, and the first page of public screenshots: the gallery has no total count, so "48+" when there are more.
const { data: documents } = useAsyncData("home-documents", () => informationRepository($api).listDocuments(), { lazy: true, default: () => null });
const { data: images } = useAsyncData("home-images", () => galleryRepository($api).listImages(), { lazy: true, default: () => null });

const carrierCount = computed(() => carriers.value?.length ?? null);
const commanderCount = computed(() => commanderGroups.value?.reduce((sum, group) => sum + group.users.length, 0) ?? null);
const documentCount = computed(() => documents.value?.length ?? null);
const imageCount = computed(() => images.value?.items.length ?? null);
const moreImages = computed(() => !!images.value?.nextCursor);
</script>
