<template>
  <PageHeader :page-title="pageTitle" :label="$ts('label')" :label-code="carrier?.callsign" back-navigation-name="carrier">
    <template v-if="carrier" #readout>
      <HudStat :label="$ts('carrier.fields.location')" :value="carrier.currentLocation || null" size="lg" tone="highlight" align="end" />
    </template>
    <template v-if="canEdit && !editing" #buttons>
      <Button variant="secondary" @click="editing = true">
        <LucidePen />
        {{ $t("common.edit") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <!-- Unknown id -->
    <div v-if="notFound" class="grid place-items-center gap-4 py-16 text-center">
      <LucideRadar class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="text-muted-foreground">{{ $t("not-found") }}</p>
      <i18n-link :to="{ name: 'carrier' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-registry") }}</i18n-link>
    </div>

    <HudAlert v-else-if="error" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <!-- Loading -->
    <div v-else-if="!carrier" class="grid items-start gap-6 @4xl/main:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-hidden="true">
      <div class="grid gap-6">
        <Skeleton class="h-56 rounded-none" />
        <Skeleton class="h-48 rounded-none" />
      </div>
      <Skeleton class="h-72 rounded-none" />
    </div>

    <!-- Edit (owner or admin) -->
    <CarrierForm v-else-if="editing" mode="edit" :carrier="carrier" :can-assign-owner="isAdmin" :save="save" @cancel="editing = false" />

    <!-- Dossier -->
    <div v-else class="grid items-start gap-6 @4xl/main:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div class="grid gap-6">
        <div class="bg-card hud-chamfer">
          <CarrierImage :carrier="carrier" kind="banner" class="h-48 @2xl/main:h-64">
            <div class="absolute top-4 left-4 flex flex-wrap gap-2">
              <Badge variant="solid">{{ $t(`carrier.category.${carrier.category}`) }}</Badge>
              <Badge variant="secondary"><LucideShieldCheck aria-hidden="true" />{{ $t("carrier.fields.docking") }}: {{ $t(`carrier.dockingaccess.${carrier.dockingAccess}`) }}</Badge>
            </div>
          </CarrierImage>
        </div>

        <HudPanel :title="$ts('details')" :icon="LucideIdCard" rail>
          <dl class="grid gap-x-6 gap-y-5 sm:grid-cols-2 @6xl/main:grid-cols-3">
            <div v-for="row in details" :key="row.label" class="min-w-0">
              <dt class="hud-label text-muted-foreground">{{ row.label }}</dt>
              <dd class="mt-1 truncate" :class="row.mono && 'hud-readout'">{{ row.value }}</dd>
            </div>
          </dl>
        </HudPanel>

        <HudPanel :title="$ts('carrier.fields.services')" :icon="LucideBlocks">
          <template #actions>
            <Badge variant="secondary">{{ carrier.services.length }}</Badge>
          </template>
          <div v-if="serviceGroups.length" class="grid gap-5">
            <div v-for="group in serviceGroups" :key="group.key" class="grid gap-2">
              <h3 class="hud-label text-muted-foreground">{{ $t(group.label) }}</h3>
              <ul class="flex flex-wrap gap-2">
                <li v-for="service in group.services" :key="service.name" class="flex h-9 items-center gap-2 border border-border px-3 text-xs font-medium">
                  <component :is="service.odyssey ? LucideEarth : LucideCheck" class="size-3.5 text-highlight" aria-hidden="true" />
                  {{ service.label }}
                </li>
              </ul>
            </div>
          </div>
          <p v-else class="text-sm text-muted-foreground">{{ $t("no-services") }}</p>
        </HudPanel>

        <CarrierMarket :market="carrier.market" />
        <CarrierCargo v-if="isMember" :carrier-id="carrier.id" :carrier-name="carrier.name" />
      </div>

      <!-- Telemetry: only in full carriers (owner/admin) -->
      <HudPanel v-if="hasTelemetry(carrier)" :title="$ts('carrier.form.telemetry')" :icon="LucideGauge" rail>
        <div class="grid gap-6">
          <div class="grid gap-2">
            <p class="hud-label text-muted-foreground">{{ $t("carrier.fields.fuel") }}</p>
            <DefaultProgressData :progress="percentOf(carrier.fuelLevel, CARRIER_FUEL_CAPACITY)" :data-string="`${$tn(carrier.fuelLevel)} / ${$tn(CARRIER_FUEL_CAPACITY)} t`" color="var(--amber)" />
            <p class="text-xs text-muted-foreground">{{ $t("fuel-hint") }}</p>
            <p v-if="carrier.fuelSince" class="text-xs text-muted-foreground">{{ $t("journal-time", { time: journalTime(carrier.fuelSince) }) }}</p>
          </div>
          <div class="grid gap-2">
            <p class="hud-label text-muted-foreground">{{ $t("carrier.fields.cargo") }}</p>
            <DefaultProgressData :progress="percentOf(carrier.cargoUsed, carrier.cargoSpace)" :data-string="`${$tn(carrier.cargoUsed)} / ${$tn(carrier.cargoSpace)} t`" />
            <p class="text-xs text-muted-foreground">{{ $t("cargo-hint") }}</p>
          </div>
          <HudDivider>{{ $t("finances") }}</HudDivider>
          <div class="grid gap-3">
            <div class="grid gap-5 sm:grid-cols-3 @4xl/main:grid-cols-1 @7xl/main:grid-cols-3">
              <HudStat :label="$ts('balance')" unit="cr" tone="highlight">{{ $tn(carrier.balance) }}</HudStat>
              <HudStat :label="$ts('reserve')" unit="cr">{{ $tn(carrier.reserveBalance ?? 0) }}</HudStat>
              <HudStat :label="$ts('available')" unit="cr">{{ $tn(carrier.availableBalance ?? 0) }}</HudStat>
            </div>
            <p v-if="carrier.financeSince" class="text-xs text-muted-foreground">{{ $t("journal-time", { time: journalTime(carrier.financeSince) }) }}</p>
          </div>
        </div>
      </HudPanel>
      <HudPanel v-else :title="$ts('carrier.form.telemetry')" :icon="LucideGauge">
        <p class="text-sm text-muted-foreground">{{ $t("telemetry-restricted") }}</p>
      </HudPanel>

      <GalleryCarrierStrip :carrier-id="carrier.id" class="@4xl/main:col-span-2" />
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
import { LucideBlocks, LucideCheck, LucideEarth, LucideGauge, LucideIdCard } from "@lucide/vue";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";
import type { CarrierFormValues } from "~/utils/carrier";

const { $api } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const route = useRoute();
const carrierApi = carrierRepository($api);
const { user, isLoggedIn, isAdmin, isMember, ready } = useAuth();
const { message } = useApiError();

const carrierId = computed(() => String(route.params.id));
const editing = ref(false);

/**
 * Admins load the full carrier directly. Everyone else gets the public one, and owners then
 * the full one: `GET /carrier/:id` answers 403 to other members (and 500 for ownerless
 * carriers), so only ask for it when the public owner name matches.
 */
async function loadCarrier(id: string): Promise<Carrier> {
  await ready();
  if (isAdmin.value) return carrierApi.getCarrier(id);
  const publicCarrier = await carrierApi.getPublicCarrier(id);
  if (!isCarrierOwner(publicCarrier, user.value)) return publicCarrier;
  try {
    return await carrierApi.getCarrier(id);
  } catch (error) {
    // The CMDR name matched, but the API says it's not theirs.
    if (getHttpStatus(error) === 403) return publicCarrier;
    throw error;
  }
}

const {
  data: carrier,
  error,
  refresh,
} = useAsyncData(
  () => `carrier-${carrierId.value}`,
  () => loadCarrier(carrierId.value),
  { lazy: true, default: () => null }
);

watch(isLoggedIn, () => {
  editing.value = false;
  refresh();
});

const journalTimeFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "short" }));
const journalTime = (timestamp: string) => journalTimeFormat.value.format(new Date(timestamp));

const notFound = computed(() => getHttpStatus(error.value) === 404);
const canEdit = computed(() => !!carrier.value && hasTelemetry(carrier.value) && (isAdmin.value || isCarrierOwner(carrier.value, user.value)));

const pageTitle = computed(() => carrier.value?.name ?? (notFound.value ? $ts("not-found-title") : "…"));
useHead({ title: () => `${carrier.value?.name ?? $ts("label")} | Ruehrstaat Squadron` });

const details = computed(() => {
  const current = carrier.value;
  if (!current) return [];
  return [
    { label: $ts("carrier.fields.callsign"), value: current.callsign, mono: true },
    { label: $ts("carrier.fields.market-id"), value: current.marketId, mono: true },
    { label: $ts("carrier.fields.category"), value: $ts(`carrier.category.${current.category}`) },
    { label: $ts("carrier.fields.docking"), value: $ts(`carrier.dockingaccess.${current.dockingAccess}`) },
    { label: $ts("carrier.fields.owner"), value: current.owner || $ts("carrier.form.no-owner") },
    { label: $ts("carrier.fields.location"), value: current.currentLocation || $ts("carrier.fields.location-unknown") },
  ];
});

const serviceGroups = computed(() => {
  const services = sortServices(carrier.value?.services ?? []);
  return [
    { key: "standard", label: "carrier.form.services-standard", services: services.filter((service) => !service.odyssey) },
    { key: "odyssey", label: "carrier.form.services-odyssey", services: services.filter((service) => service.odyssey) },
  ].filter((group) => group.services.length);
});

async function save(values: CarrierFormValues) {
  const current = carrier.value;
  if (!current) return;
  const body = carrierUpdateBody(current, values, isAdmin.value);
  if (Object.keys(body).length) {
    await carrierApi.updateCarrier(current.id, body);
    // Reload instead of using the PATCH response: the API doesn't load the owner for it.
    await refresh();
    toast.success($ts("saved", { name: values.name }));
  }
  editing.value = false;
}
</script>
