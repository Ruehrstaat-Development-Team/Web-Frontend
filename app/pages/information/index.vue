<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="DB" :description="$ts('description')" />
  <PageContent>
    <PagePlaceholder :icon="LucideDatabase" />
  </PageContent>
</template>

<script lang="ts" setup>
import { LucideDatabase } from "@lucide/vue";

const { $ts } = useI18n();
useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});
</script>
