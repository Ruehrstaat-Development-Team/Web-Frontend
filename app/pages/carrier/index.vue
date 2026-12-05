<template>
  <PageHeader :page-title="$ts('carriers')">
    <template v-slot:buttons>
      <I18nLink :to="{ name: 'carrier-new' }">
        <Button variant="secondary" v-if="user?.isAdmin">
          <LucidePlus />
          <span>{{ $t("common.create") }}</span>
        </Button>
      </I18nLink>
    </template>
  </PageHeader>
  <PageContent>
    <PageCarrierSectionOwner :carriers="privateData" v-if="privateData != null && privateData.length > 0" />
    <PageCarrierSectionPublic :carriers="publicData" v-if="publicData != null" />
  </PageContent>
</template>

<script lang="ts" setup>
definePageMeta({
  keepalive: true,
});
useHead({
  title: "Carrier | Ruehrstaat Squadron",
  meta: [
    {
      name: "description",
      content: "View and manage your carriers.",
    },
  ],
});
const { $api } = useNuxtApp();
const carrierApi = carrierRepository($api);
const { user, isLoggedIn, ready } = useAuth();

// Already ordered by the API (flagship, freighter, support vessel, other).
const { data: publicData } = useAsyncData("carrier-index", () => carrierApi.getCarriersByCategory(), {
  lazy: true,
  default: () => null,
});

const { data: privateData, refresh: privateRefresh } = useAsyncData(
  "carrier-index-private",
  async () => {
    await ready();
    return isLoggedIn.value ? carrierApi.getMyCarriers() : null;
  },
  {
    lazy: true,
    default: () => null,
  }
);

watch(isLoggedIn, () => privateRefresh());
</script>
