<template>
  <HudPanel :title="$ts('cargo.title')" :icon="LucideBoxes">
    <template #actions>
      <Button v-if="cargo?.canCount" variant="secondary" size="sm" @click="countOpen = true">
        <LucideClipboardList />
        {{ $t("cargo.count") }}
      </Button>
    </template>

    <HudAlert v-if="error" variant="error">{{ message(error) }}</HudAlert>

    <div v-else-if="!cargo" class="grid gap-2" aria-hidden="true">
      <Skeleton v-for="n in 3" :key="n" class="h-8 rounded-none" />
    </div>

    <div v-else class="grid gap-5">
      <HudMeter v-if="tracking" :label="$ts('cargo.stored')" :total="tracking.total">
        <div
          class="hud-bar"
          role="progressbar"
          :aria-valuenow="held"
          aria-valuemin="0"
          :aria-valuemax="tracking.total"
          :aria-valuetext="$ts('cargo.tracked', { tracked: $tn(held), total: $tn(tracking.total) })"
        >
          <div class="h-full shrink-0 bg-chart-2 transition-[width] duration-500 ease-out motion-reduce:transition-none" :style="{ width: `${Math.min(100, percentOf(held, tracking.total))}%` }" />
        </div>
        <template #legend>
          <HudMeterRow swatch="bg-chart-2" :value="held" :total="tracking.total">{{ $t("cargo.tracked-counted") }}</HudMeterRow>
          <HudMeterRow swatch="border border-input bg-muted" :value="Math.max(0, tracking.total - held)" :total="tracking.total">{{ $t("cargo.tracked-uncounted") }}</HudMeterRow>
        </template>
        <template #notes>
          <p class="text-xs text-muted-foreground">{{ $t("cargo.tracked-hint", { time: fullTime(tracking.since) }) }}</p>
        </template>
      </HudMeter>

      <p v-if="!counted" class="text-sm text-muted-foreground">
        {{ $t("cargo.not-counted") }}
        <template v-if="cargo.canCount">{{ $t("cargo.not-counted-owner") }}</template>
      </p>

      <template v-if="counted || showAll">
        <section v-for="group in groups" :key="group.category" class="grid gap-1.5" :aria-labelledby="`cargo-${group.category}`">
          <h3 :id="`cargo-${group.category}`" class="hud-label text-muted-foreground">{{ $t(commodityCategoryKey(group.category)) }}</h3>
          <ul class="divide-y divide-border border-y border-border">
            <li v-for="item in group.items" :key="item.commodity" class="grid grid-cols-[minmax(0,1fr)_6rem] items-baseline gap-x-4 py-1.5 text-sm" :class="!item.count && 'text-muted-foreground'">
              <span class="truncate">{{ item.name }}</span>
              <span class="hud-readout text-right">{{ $tn(item.count) }} t</span>
            </li>
          </ul>
        </section>
        <p v-if="!groups.length" class="text-sm text-muted-foreground">{{ $t("cargo.empty") }}</p>
      </template>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <p v-if="cargo.countedAt" class="text-xs text-muted-foreground">{{ $t("cargo.counted", { time: fullTime(cargo.countedAt) }) }}</p>
        <Button variant="tertiary" size="sm" class="ml-auto px-0" @click="showAll = !showAll">{{ $t(showAll ? "cargo.show-held" : "cargo.show-all") }}</Button>
      </div>
    </div>
  </HudPanel>

  <ColonisationCargoCountDialog v-model:open="countOpen" :carrier="{ id: carrierId, name: carrierName }" @saved="onCounted" />
</template>

<script lang="ts" setup>
import { LucideBoxes } from "@lucide/vue";

// What the carrier holds, as counted by its owner and changed by trades and transfers since.
// Squadron members only.
const props = defineProps<{ carrierId: string; carrierName: string }>();
const emit = defineEmits<{ counted: [] }>();

const { $api } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const colonisationApi = colonisationRepository($api);
const { message } = useApiError();
const { trade, lookup } = useCommodities();

const cargo = ref<CarrierCargo | null>(null);
const error = ref<unknown>(null);
const showAll = ref(false);
const countOpen = ref(false);

async function load() {
  error.value = null;
  try {
    cargo.value = await colonisationApi.getCarrierCargo(props.carrierId);
  } catch (err) {
    error.value = err;
  }
}
watch(() => props.carrierId, load, { immediate: true });

function onCounted(saved: CarrierCargo) {
  cargo.value = saved;
  emit("counted");
}

const counted = computed(() => !!cargo.value && (!!cargo.value.countedAt || cargo.value.items.length > 0));
const held = computed(() => (cargo.value?.items ?? []).reduce((sum, item) => sum + item.count, 0));

/** Owner and admins: the hold's total from carrier management, to compare with what's counted. */
const tracking = computed(() => {
  const current = cargo.value;
  return current?.cargoUsed && current.cargoSince ? { total: current.cargoUsed, since: current.cargoSince } : null;
});

type Row = { commodity: string; name: string; category: string; count: number };

/** Held commodities, or with "show all" every trade commodity at 0 t too, grouped by category. */
const groups = computed(() => {
  const rows = new Map<string, Row>();
  for (const item of cargo.value?.items ?? []) {
    if (item.count > 0 || showAll.value) rows.set(item.commodity, { commodity: item.commodity, name: item.name, category: item.category, count: item.count });
  }
  if (showAll.value) {
    for (const commodity of trade.value) {
      if (!rows.has(commodity.symbol)) rows.set(commodity.symbol, { commodity: commodity.symbol, name: commodity.name, category: commodity.category, count: 0 });
    }
  }
  const byCategory = new Map<string, Row[]>();
  for (const row of rows.values()) {
    const category = row.category || lookup(row.commodity)?.category || "";
    byCategory.set(category, [...(byCategory.get(category) ?? []), row]);
  }
  const locale = $getLocale();
  return [...byCategory.entries()]
    .map(([category, items]) => ({ category, items: items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale)) }))
    .sort((a, b) => a.category.localeCompare(b.category, locale));
});

const fullFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "short" }));

function fullTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : fullFormat.value.format(date);
}
</script>
