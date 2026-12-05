<template>
  <PageHeader :page-title="$ts('title')" back-navigation-name="carrier"> </PageHeader>
  <PageContent>
    <PageCarrierIDCardGeneralDetails
      :model-value="carrier"
      :edit="edit"
      :user-options="users ?? undefined"
      :category-options="categoryOptions ?? undefined"
      :docking-access-options="dockingAccessOptions ?? undefined"
    />
  </PageContent>
</template>

<script lang="ts" setup>
definePageMeta({
  middleware: ["admin"],
});

const { $api } = useNuxtApp();
const carrierApi = carrierRepository($api);
const userApi = userRepository($api);

const { data: services } = useAsyncData("carrier-services", () => carrierApi.getServices());
const { data: users } = useAsyncData("carrier-users", () => userApi.getAllUsers());
const { data: categoryOptions } = useAsyncData("carrier-categories", () => carrierApi.getCategories());
const { data: dockingAccessOptions } = useAsyncData("carrier-docking-access", () => carrierApi.getDockingAccessOptions());

const carrier = ref<Carrier>(emptyCarrier());
const edit = ref(true);
</script>

<style lang="scss" scoped></style>
