<template>
  <PageHeader pageTitle="Settings"> </PageHeader>
</template>

<script lang="ts" setup>
definePageMeta({
  middleware: ["auth"],
});

useHead({
  title: "Settings | Ruehrstaat Squadron",
  meta: [
    {
      name: "description",
      content: "Manage your account settings and preferences.",
    },
  ],
});
</script>

<style lang="scss" scoped></style>
