<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <HudStat :label="$ts('stat-active')" :value="projects ? activeCount : null" size="lg" tone="highlight" align="end" />
    </template>
    <template #buttons>
      <Button variant="primary" @click="createOpen = true">
        <LucidePlus />
        {{ $t("colonisation.project.create") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-8">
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
        <ColonisationLegend />
      </div>

      <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <div v-else-if="!projects" class="grid gap-4 @3xl/main:grid-cols-2" aria-hidden="true">
        <Skeleton v-for="n in 4" :key="n" class="h-44 rounded-none" />
      </div>

      <div v-else-if="!projects.length" class="grid place-items-center gap-4 border border-dashed border-border px-6 py-16 text-center">
        <LucideConstruction class="size-10 text-muted-foreground" aria-hidden="true" />
        <p class="max-w-md text-muted-foreground">{{ $t(status === "active" ? "empty-active" : "empty") }}</p>
      </div>

      <ul v-else class="grid gap-4 @3xl/main:grid-cols-2">
        <li v-for="project in projects" :key="project.id">
          <i18n-link :to="{ name: 'colonisation-id', params: { id: project.id } }" class="group grid h-full gap-4 bg-card p-5 transition-colors hud-chamfer hover:bg-muted/60">
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <h2 class="truncate font-headline text-lg font-semibold group-hover:text-highlight">{{ project.name }}</h2>
                <p class="truncate text-sm text-muted-foreground">{{ project.system || "–" }}</p>
              </div>
              <div class="flex shrink-0 flex-wrap justify-end gap-1.5">
                <Badge v-if="project.joined" variant="solid">{{ $t("joined") }}</Badge>
                <Badge v-if="project.status !== 'active'" variant="secondary">{{ $t(`status.${project.status}`) }}</Badge>
              </div>
            </div>

            <div class="grid gap-2">
              <ColonisationBar
                :required="project.totals.required"
                :provided="project.totals.provided"
                :on-carriers="project.totals.onCarriers"
                :in-ships="project.totals.inShips"
                :name="project.name"
              />
              <p class="hud-readout flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground">
                <span>
                  <span class="text-foreground">{{ $tn(project.totals.provided) }}</span> / {{ $tn(project.totals.required) }} t {{ $t("colonisation.provided") }}
                </span>
                <span v-if="project.totals.toBuy > 0" class="text-highlight">{{ $tn(project.totals.toBuy) }} t {{ $t("colonisation.to-buy") }}</span>
                <span v-else class="text-success">{{ $t("colonisation.covered") }}</span>
              </p>
            </div>

            <dl class="mt-auto flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <div class="flex items-center gap-1.5">
                <LucidePackage class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("commodities") }}</dt>
                <dd>{{ $tc("commodity-count", project.commodities) }}</dd>
              </div>
              <div class="flex items-center gap-1.5">
                <LucideUsers class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("participants") }}</dt>
                <dd>{{ $tc("participant-count", project.participants) }}</dd>
              </div>
              <div class="flex items-center gap-1.5">
                <LucideRocket class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("carriers") }}</dt>
                <dd>{{ $tc("carrier-count", project.carriers) }}</dd>
              </div>
              <div v-if="project.site" class="flex items-center gap-1.5">
                <LucideConstruction class="size-3.5" aria-hidden="true" />
                <dt class="sr-only">{{ $t("construction") }}</dt>
                <dd>{{ $t("construction-progress", { progress: $tn(project.site.progress, PERCENT) }) }}</dd>
              </div>
            </dl>
          </i18n-link>
        </li>
      </ul>
    </div>
  </PageContent>

  <ColonisationProjectDialog v-model:open="createOpen" :project="null" @saved="opened" />
</template>

<script lang="ts" setup>
definePageMeta({ middleware: ["members"] });

const STATUSES = ["active", "complete", "archived", "all"] as const;
const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const colonisationApi = colonisationRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const status = ref<(typeof STATUSES)[number]>("active");
const createOpen = ref(false);

const {
  data: projects,
  error,
  refresh,
} = useAsyncData(
  () => `colonisation-projects-${status.value}`,
  () => colonisationApi.listProjects(status.value),
  { lazy: true, default: () => null }
);

const activeCount = computed(() => (projects.value ?? []).filter((project) => project.status === "active").length);

function opened(project: ColonisationProject) {
  navigateTo($localeRoute({ name: "colonisation-id", params: { id: project.id } }));
}
</script>
