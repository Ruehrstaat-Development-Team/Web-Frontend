<template>
  <PageIndexHero :carriers="carrierCount" :commanders="commanderCount" />
  <PageContent class="grid gap-16 pt-12 pb-20">
    <PageIndexSectionGeneralInformation :carriers="carrierCount" :commanders="commanderCount" />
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

const carrierCount = computed(() => carriers.value?.length ?? null);
const commanderCount = computed(() => commanderGroups.value?.reduce((sum, group) => sum + group.users.length, 0) ?? null);
</script>
