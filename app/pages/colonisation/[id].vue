<template>
  <div />
</template>

<script lang="ts" setup>
// Colonisation projects are logistics operations now, with the same id.
definePageMeta({
  middleware: [
    (to) => {
      const { $localeRoute } = useNuxtApp();
      return navigateTo($localeRoute({ name: "logistics-id", params: { id: String(to.params.id) } }), { replace: true, redirectCode: 301 });
    },
  ],
});
</script>
