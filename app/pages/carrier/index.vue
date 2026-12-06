<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <div class="flex gap-8">
        <HudStat :label="$ts('stat-carriers')" :value="totalCarriers" size="lg" tone="highlight" align="end" />
        <HudStat :label="$ts('stat-services')" :value="totalServices" size="lg" align="end" />
      </div>
    </template>
    <template v-if="isAdmin" #buttons>
      <i18n-link :to="{ name: 'carrier-new' }" :class="buttonVariants({ variant: 'secondary' })">
        <LucidePlus />
        {{ $t("create") }}
      </i18n-link>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-12">
      <!-- Quick access to the user's own carriers; they are also in the registry below -->
      <section v-if="ownCarriers.length" class="grid gap-4" aria-labelledby="carriers-own">
        <HudSectionLabel id="carriers-own" as="h2">{{ $t("section-own") }}</HudSectionLabel>
        <div class="grid gap-4 sm:grid-cols-2 @4xl/main:grid-cols-3 @6xl/main:grid-cols-4">
          <CarrierQuickLink v-for="carrier in ownCarriers" :key="carrier.id" :carrier="carrier" />
        </div>
      </section>

      <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <!-- Loading -->
      <div v-else-if="!groups" class="grid gap-4 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3">
        <CarrierCardSkeleton v-for="n in 6" :key="n" />
      </div>

      <div v-else-if="!visibleGroups.length" class="grid place-items-center gap-3 py-16 text-center">
        <LucideRadar class="size-10 text-muted-foreground" aria-hidden="true" />
        <p class="text-muted-foreground">{{ $t("empty") }}</p>
      </div>

      <!-- Public registry by category: flagship, freighter, support vessel, other -->
      <section v-for="group in visibleGroups" :key="group.category" class="grid gap-4" :aria-labelledby="`carriers-${group.category}`">
        <div class="flex items-baseline justify-between gap-4">
          <HudSectionLabel :id="`carriers-${group.category}`" as="h2" :code="String(group.carriers.length)">{{ $t(`carrier.category.${group.category}`) }}</HudSectionLabel>
        </div>
        <div class="grid gap-4 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3">
          <CarrierCard v-for="carrier in group.carriers" :key="carrier.id" :carrier="carrier" />
        </div>
      </section>
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const carrierApi = carrierRepository($api);
const { user, isLoggedIn, isAdmin, ready } = useAuth();
const { message } = useApiError();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

const { data: groups, error, refresh } = useAsyncData("carrier-registry", () => carrierApi.getCarriersByCategory(), { lazy: true, default: () => null });

// Admins get every carrier from this endpoint: keep the section to the user's own ones.
const { data: privateCarriers, refresh: refreshPrivate } = useAsyncData(
  "carrier-registry-own",
  async () => {
    await ready();
    return isLoggedIn.value ? carrierApi.getMyCarriers() : [];
  },
  { lazy: true, default: () => [] as Carrier[] }
);
watch(isLoggedIn, () => refreshPrivate());

// Both lists in display order (category, then name); filter() copies, so sorting in place is safe.
const ownCarriers = computed(() => (privateCarriers.value ?? []).filter((carrier) => isCarrierOwner(carrier, user.value)).sort(compareCarriers));
const visibleGroups = computed(() => (groups.value ?? []).filter((group) => group.carriers.length).sort((a, b) => carrierCategoryRank(a.category) - carrierCategoryRank(b.category)));
const totalCarriers = computed(() => (groups.value ? visibleGroups.value.reduce((sum, group) => sum + group.carriers.length, 0) : null));
const totalServices = computed(() => (groups.value ? visibleGroups.value.reduce((sum, group) => sum + group.carriers.reduce((n, c) => n + c.services.length, 0), 0) : null));
</script>
