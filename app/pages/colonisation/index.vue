<template>
  <div />
</template>

<script lang="ts" setup>
// The colonisation planner became Logistics: old links and bookmarks land there.
definePageMeta({
  middleware: [
    () => {
      const { $localeRoute } = useNuxtApp();
      return navigateTo($localeRoute({ name: "logistics" }), { replace: true, redirectCode: 301 });
    },
  ],
});
</script>
