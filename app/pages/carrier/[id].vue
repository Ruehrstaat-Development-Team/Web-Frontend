<template>
  <PageHeader :page-title="carrier?.name || ''" back-navigation-name="carrier">
    <template v-slot:buttons>
      <Button variant="secondary" v-if="((carrier?.ownerId && carrier?.ownerId === user?.id) || user?.isAdmin) && !edit" @click="edit = true">
        <LucidePen /> <span>{{ $t("common.edit") }}</span>
      </Button>
      <Button variant="secondary" v-if="edit" @click="save">
        <LucideSave /> <span>{{ $t("common.save") }}</span>
      </Button>
      <Button variant="default" v-if="edit" @click="edit = false">
        <LucideX /> <span>{{ $t("common.cancel") }}</span>
      </Button>
    </template>
  </PageHeader>
  <PageContent>
    <div class="flex flex-col gap-4 @5xl/main:flex-row">
      <div class="flex-grow @container/carrier-section">
        <PageCarrierIDSectionGeneralDetails :carrier="carrier" :edit="edit" v-if="carrier" class="mb-4" />
        <PageCarrierIDSectionFuelAndCargo :carrier="carrier" v-if="carrier" class="mb-4" />
        <PageCarrierIDSectionBalance :carrier="carrier" v-if="carrier" />
      </div>
      <!-- <div>
				<PageCarrierIDCardRoute/>
			</div> -->
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
const { $api } = useNuxtApp();
const carrierApi = carrierRepository($api);
const { id } = useRoute().params as { id: string };
const { user, isLoggedIn, ready } = useAuth();
const edit = ref(true);

const save = async () => {
  edit.value = false;
};

const {
  data: carrier,
  status,
  error,
  refresh,
  clear,
} = useAsyncData(
  "carrier-id-" + id,
  async () => {
    await ready();
    if (isLoggedIn.value) {
      try {
        return await carrierApi.getCarrier(id);
      } catch (error) {
        // Neither owner nor admin: fall back to the public view.
        if (getHttpStatus(error) !== 403) throw error;
      }
    }
    return carrierApi.getPublicCarrier(id);
  },
  {
    dedupe: "cancel",
    transform: (data) => {
      if (data) {
        data.services.sort((a, b) => (a.odyssey === b.odyssey ? 0 : a.odyssey ? 1 : -1));
      }
      return data;
    },
  }
);

useHead({
  title: carrier?.value?.name || "Carrier",
  meta: [
    {
      name: "description",
      content: `View and manage the carrier ${carrier?.value?.name || ""}.`,
    },
  ],
});

watch(isLoggedIn, () => {
  edit.value = false;
  refresh();
});
</script>

<style lang="scss" scoped></style>
