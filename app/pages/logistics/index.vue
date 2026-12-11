<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <HudStat :label="$ts('stat-active')" :value="operations ? activeCount : null" size="lg" tone="highlight" align="end" />
    </template>
    <template #buttons>
      <Button variant="primary" @click="createOpen = true">
        <LucidePlus />
        {{ $t("logistics.operation.create") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-8">
      <div class="grid gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <Select v-model="status">
            <SelectTrigger class="w-56" :aria-label="$ts('filter-status')">
              <LucideFilter class="text-muted-foreground" aria-hidden="true" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in STATUSES" :key="option" :value="option">{{ $t(`status.${option}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <LogisticsLegend />
        </div>
        <div v-if="typesShown.length > 1" class="flex flex-wrap gap-2" role="group" :aria-label="$ts('filter-type')">
          <Button size="sm" :variant="type === null ? 'primary' : 'secondary'" :aria-pressed="type === null" @click="type = null">{{ $t("all-types") }}</Button>
          <Button
            v-for="option in typesShown"
            :key="option"
            size="sm"
            :variant="type === option ? 'primary' : 'secondary'"
            :aria-pressed="type === option"
            @click="type = type === option ? null : option"
          >
            <component :is="OPERATION_TYPE_INFO[option].icon" aria-hidden="true" />
            {{ $t(`logistics.type.${option}.name`) }}
          </Button>
        </div>
      </div>

      <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <div v-else-if="!operations" class="grid gap-4 @3xl/main:grid-cols-2" aria-hidden="true">
        <Skeleton v-for="n in 4" :key="n" class="h-52 rounded-none" />
      </div>

      <div v-else-if="!shown.length" class="grid place-items-center gap-4 border border-dashed border-border px-6 py-16 text-center">
        <LucideTruck class="size-10 text-muted-foreground" aria-hidden="true" />
        <p class="max-w-md text-muted-foreground">{{ $t(status === "active" && !type ? "empty-active" : "empty") }}</p>
      </div>

      <ul v-else class="grid gap-4 @3xl/main:grid-cols-2">
        <li v-for="operation in shown" :key="operation.id">
          <i18n-link :to="{ name: 'logistics-id', params: { id: operation.id } }" class="group grid h-full gap-4 bg-card p-5 transition-colors hud-chamfer hover:bg-muted/60">
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <component :is="OPERATION_TYPE_INFO[operation.type].icon" class="size-3.5 shrink-0 text-highlight" aria-hidden="true" />
                  {{ $t(`logistics.type.${operation.type}.name`) }}
                </p>
                <h2 class="truncate font-headline text-lg font-semibold group-hover:text-highlight">{{ operation.name }}</h2>
                <p class="truncate text-sm text-muted-foreground">{{ destinationOf(operation) || "–" }}</p>
              </div>
              <div class="flex shrink-0 flex-wrap justify-end gap-1.5">
                <Badge v-if="operation.joined" variant="solid">{{ $t("joined") }}</Badge>
                <Badge v-if="operation.status === 'archived'" variant="secondary">{{ $t("status.archived") }}</Badge>
              </div>
            </div>

            <!-- The phase it is in, and how far along the phases that is -->
            <p class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <span class="flex items-center gap-2">
                <LogisticsPhaseMark :type="operation.type" :phase="operation.phase" size="sm" />
                <span class="text-sm font-medium">{{ $t(phaseKey(operation.type, operation.phase)) }}</span>
                <span class="hud-readout text-xs text-muted-foreground" aria-hidden="true">{{ operation.phases.indexOf(operation.phase) + 1 }}/{{ operation.phases.length }}</span>
                <span class="sr-only">{{ $t("logistics.phase.position", { at: operation.phases.indexOf(operation.phase) + 1, count: operation.phases.length }) }}</span>
              </span>
              <span v-if="windowNote(operation)" class="text-xs text-muted-foreground">{{ windowNote(operation) }}</span>
            </p>

            <div class="grid gap-2">
              <LogisticsBar
                :required="operation.totals.required"
                :delivered="operation.totals.delivered"
                :on-carriers="operation.totals.onCarriers"
                :in-ships="operation.totals.inShips"
                :name="operation.name"
              />
              <p class="hud-readout flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground">
                <span>
                  <span class="text-foreground">{{ $tn(operation.totals.delivered) }}</span> / {{ $tn(operation.totals.required) }} t {{ $t(deliveredKey(operation.type)) }}
                </span>
                <span v-if="headline(operation).value === null" class="text-success">{{ $t("logistics.covered") }}</span>
                <span v-else :class="headline(operation).tone === 'highlight' ? 'text-highlight' : headline(operation).tone === 'success' ? 'text-success' : ''">
                  {{ $tn(headline(operation).value!) }} t {{ $t(headline(operation).key) }}
                </span>
              </p>
            </div>

            <dl class="mt-auto flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <div class="flex items-center gap-1.5">
                <LucidePackage class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("commodities") }}</dt>
                <dd>{{ $tc("commodity-count", operation.commodities) }}</dd>
              </div>
              <div class="flex items-center gap-1.5">
                <LucideUsers class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("participants") }}</dt>
                <dd>{{ $tc("participant-count", operation.participants) }}</dd>
              </div>
              <div class="flex items-center gap-1.5">
                <LucideRocket class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("carriers") }}</dt>
                <dd>{{ $tc("carrier-count", operation.carriers) }}</dd>
              </div>
              <div v-if="operation.site" class="flex items-center gap-1.5">
                <LucideConstruction class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("construction") }}</dt>
                <dd>{{ $t("construction-progress", { progress: $tn(operation.site.progress, PERCENT) }) }}</dd>
              </div>
            </dl>
          </i18n-link>
        </li>
      </ul>
    </div>
  </PageContent>

  <LogisticsOperationDialog v-model:open="createOpen" :operation="null" @saved="opened" />
</template>

<script lang="ts" setup>
definePageMeta({ middleware: ["members"] });

const STATUSES: OperationFilter[] = ["active", "done", "archived", "all"];
const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const logisticsApi = logisticsRepository($api);
const { message } = useApiError();
const { relativeTime, isPast } = useTimeFormat();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const status = ref<OperationFilter>("active");
const type = ref<OperationType | null>(null);
const createOpen = ref(false);

const {
  data: operations,
  error,
  refresh,
} = useAsyncData(
  () => `logistics-operations-${status.value}`,
  () => logisticsApi.listOperations(status.value),
  { lazy: true, default: () => null }
);

/** Only the types the list has, so the chips never lead to an empty page. */
const typesShown = computed(() => OPERATION_TYPES.filter((option) => (operations.value ?? []).some((operation) => operation.type === option)));
const shown = computed(() => (operations.value ?? []).filter((operation) => !type.value || operation.type === type.value));
const activeCount = computed(() => (operations.value ?? []).filter((operation) => operation.status === "active" && operation.phase !== "done").length);

function destinationOf(operation: LogisticsOperationSummary) {
  if (operation.type === "colonisation") return placeName(operation.site?.name ?? operation.station, operation.site?.system || operation.system);
  return placeName(operation.station, operation.system);
}

function windowNote(operation: LogisticsOperationSummary) {
  if (operation.phase === "done") return "";
  if (operation.windowStart && !isPast(operation.windowStart)) return $ts("logistics.window.starts-short", { time: relativeTime(operation.windowStart) });
  if (operation.windowEnd && !isPast(operation.windowEnd)) return $ts("logistics.window.ends-short", { time: relativeTime(operation.windowEnd) });
  return "";
}

function opened(operation: LogisticsOperation) {
  navigateTo($localeRoute({ name: "logistics-id", params: { id: operation.id } }));
}
</script>
