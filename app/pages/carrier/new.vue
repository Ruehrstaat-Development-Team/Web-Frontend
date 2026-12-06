<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="NEW" back-navigation-name="carrier" />
  <PageContent class="pb-16">
    <CarrierForm mode="create" can-assign-owner :save="create" @cancel="navigateTo($localeRoute({ name: 'carrier' }))" />
  </PageContent>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";
import type { CarrierFormValues } from "~/utils/carrier";

definePageMeta({ middleware: ["admin"] });

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

async function create(values: CarrierFormValues) {
  const carrier = await carrierRepository($api).createCarrier({ ...values, ownerId: values.ownerId || null });
  toast.success($ts("created", { name: carrier.name }));
  await navigateTo($localeRoute({ name: "carrier-id", params: { id: carrier.id } }));
}
</script>
