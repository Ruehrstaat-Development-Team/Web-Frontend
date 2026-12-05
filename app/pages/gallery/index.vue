<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="GAL" :description="$ts('description')" />
  <PageContent>
    <PagePlaceholder :icon="LucideImages" />
  </PageContent>
</template>

<script lang="ts" setup>
import { LucideImages } from "@lucide/vue";

const { $ts } = useI18n();
useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});
</script>
