<template>
  <PageHeader :page-title="pageTitle" :label="$ts('label')" :label-code="project?.system || undefined" back-navigation-name="colonisation">
    <template v-if="project" #readout>
      <HudStat v-if="project.totals.toBuy > 0" :label="$ts('colonisation.to-buy')" unit="t" size="lg" tone="highlight" align="end">{{ $tn(project.totals.toBuy) }}</HudStat>
      <HudStat v-else :label="$ts('colonisation.to-buy')" :value="$ts('colonisation.covered')" size="lg" tone="success" align="end" />
    </template>
    <template v-if="project" #buttons>
      <Button v-if="!project.joined" variant="primary" :disabled="busy" @click="join">
        <LucideUserPlus />
        {{ $t("join") }}
      </Button>
      <Button v-else variant="secondary" :disabled="busy" @click="confirmLeave">
        <LucideUserMinus />
        {{ $t("leave") }}
      </Button>
      <DropdownMenu v-if="project.canEdit">
        <DropdownMenuTrigger as-child>
          <Button variant="secondary" size="icon" :aria-label="$ts('manage')">
            <LucideEllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="editOpen = true"><LucidePen />{{ $t("edit") }}</DropdownMenuItem>
          <DropdownMenuItem v-if="project.status !== 'archived'" @select="setStatus('archived')"><LucideArchive />{{ $t("archive") }}</DropdownMenuItem>
          <DropdownMenuItem v-else @select="setStatus('active')"><LucideArchiveRestore />{{ $t("reopen") }}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="text-destructive focus:text-destructive" @select="confirmDelete"><LucideTrash2 />{{ $t("delete") }}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div v-if="notFound" class="grid place-items-center gap-4 py-16 text-center">
      <LucideConstruction class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="text-muted-foreground">{{ $t("not-found") }}</p>
      <i18n-link :to="{ name: 'colonisation' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-projects") }}</i18n-link>
    </div>

    <HudAlert v-else-if="error && !project" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <div v-else-if="!project" class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-hidden="true">
      <Skeleton class="h-[32rem] rounded-none" />
      <div class="grid gap-6">
        <Skeleton class="h-48 rounded-none" />
        <Skeleton class="h-48 rounded-none" />
      </div>
    </div>

    <div v-else class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div class="grid gap-6">
        <!-- Overall -->
        <HudPanel :title="$ts('overview')" :icon="LucideConstruction" rail>
          <template #actions>
            <span class="flex items-center gap-2 text-xs text-muted-foreground" :title="$ts(`live.${live.state.value}-hint`)">
              <span
                class="size-2 rounded-full"
                :class="live.state.value === 'live' ? 'animate-pulse bg-success' : live.state.value === 'polling' ? 'bg-amber' : 'bg-muted-foreground'"
                aria-hidden="true"
              />
              {{ $t(`live.${live.state.value}`) }}
            </span>
          </template>
          <div class="grid gap-5">
            <ColonisationBar :required="project.totals.required" :provided="project.totals.provided" :on-carriers="project.totals.onCarriers" :in-ships="project.totals.inShips" :name="project.name" />
            <!-- The figures double as the bar's key. -->
            <div class="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <div v-for="figure in figures" :key="figure.layer" class="flex items-start gap-2.5">
                <ColonisationSwatch :layer="figure.layer" class="mt-0.5" />
                <HudStat :label="figure.label" unit="t">{{ $tn(figure.value) }}</HudStat>
              </div>
            </div>

            <HudAlert v-if="project.status === 'complete'" variant="success">{{ $t("complete") }}</HudAlert>
            <HudAlert v-else-if="project.site?.failed" variant="error">{{ $t("failed") }}</HudAlert>

            <p class="text-xs text-muted-foreground">
              <template v-if="project.site">
                {{ $t("site-seen", { name: siteShortName(project.site.name) || project.site.marketId, progress: $tn(project.site.progress, PERCENT), time: fullTime(project.site.seenAt) }) }}
              </template>
              <template v-else>{{ $t("no-site") }}</template>
            </p>
          </div>
        </HudPanel>

        <!-- Commodities -->
        <HudPanel :title="$ts('commodities')" :icon="LucidePackage">
          <template #actions>
            <label class="flex items-center gap-2 text-xs text-muted-foreground">
              <input v-model="hideCovered" type="checkbox" class="size-3.5 accent-primary" />
              {{ $t("hide-covered") }}
            </label>
          </template>
          <ul v-if="resources.length" class="divide-y divide-border border-y border-border">
            <ColonisationResourceRow v-for="resource in resources" :key="resource.commodity" :resource="resource" />
          </ul>
          <p v-else class="text-sm text-muted-foreground">{{ $t(project.resources.length ? "all-covered" : "no-commodities") }}</p>
        </HudPanel>
      </div>

      <div class="grid gap-6">
        <!-- Carriers -->
        <HudPanel :title="$ts('carriers')" :icon="LucideRocket">
          <template #actions>
            <Badge variant="secondary">{{ project.carriers.length }}</Badge>
          </template>
          <div class="grid gap-4">
            <ul v-if="project.carriers.length" class="grid gap-3">
              <li v-for="carrier in project.carriers" :key="carrier.id" class="grid gap-1.5 border border-border p-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <i18n-link :to="{ name: 'carrier-id', params: { id: carrier.id } }" class="block truncate font-medium hover:text-highlight">{{ carrier.name }}</i18n-link>
                    <p class="hud-readout truncate text-xs text-muted-foreground">
                      {{ carrier.callsign }}<template v-if="carrier.owner"> · CMDR {{ carrier.owner.cmdrName }}</template>
                    </p>
                  </div>
                  <div class="flex shrink-0 gap-1">
                    <Button
                      v-if="ownsCarrier(carrier)"
                      variant="ghost"
                      size="icon"
                      :aria-label="$ts('count-hold', { name: carrier.name })"
                      :title="$ts('count-hold', { name: carrier.name })"
                      @click="countCarrier = carrier"
                    >
                      <LucideClipboardList />
                    </Button>
                    <Button
                      v-if="ownsCarrier(carrier) || project.canEdit"
                      variant="ghost"
                      size="icon"
                      :aria-label="$ts('remove-carrier', { name: carrier.name })"
                      :title="$ts('remove-carrier', { name: carrier.name })"
                      @click="confirmRemoveCarrier(carrier)"
                    >
                      <LucideX />
                    </Button>
                  </div>
                </div>
                <p class="text-xs" :class="carrier.countedAt ? 'text-muted-foreground' : 'text-amber'">
                  {{ carrier.countedAt ? $t("counted", { time: fullTime(carrier.countedAt) }) : carrier.tracked ? $t("partly-counted") : $t("not-counted") }}
                </p>
                <p v-if="carrier.otherProjects.length" class="text-xs text-muted-foreground">{{ $t("colonisation.also-in", { projects: carrier.otherProjects.map((p) => p.name).join(", ") }) }}</p>
              </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">{{ $t("no-carriers") }}</p>

            <div v-if="addableCarriers.length" class="flex flex-wrap gap-2">
              <Select v-model="carrierToAdd">
                <SelectTrigger class="min-w-0 flex-1" :aria-label="$ts('add-carrier')">
                  <SelectValue :placeholder="$ts('add-carrier')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="carrier in addableCarriers" :key="carrier.id" :value="carrier.id">{{ carrier.name }} · {{ carrier.callsign }}</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="secondary" :disabled="!carrierToAdd || busy" @click="addCarrier">
                <LucidePlus />
                {{ $t("add") }}
              </Button>
            </div>
          </div>
        </HudPanel>

        <!-- Commanders -->
        <HudPanel :title="$ts('participants')" :icon="LucideUsers">
          <template #actions>
            <Badge variant="secondary">{{ project.participants.length }}</Badge>
          </template>
          <ul v-if="project.participants.length" class="divide-y divide-border">
            <li v-for="participant in project.participants" :key="participant.id" class="grid gap-0.5 py-2.5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="truncate font-medium">CMDR {{ participant.cmdrName }}</span>
                <span class="hud-readout shrink-0 text-xs text-muted-foreground">{{ shipTonnage(participant.id) }} t</span>
              </div>
              <p class="text-xs text-muted-foreground">{{ participant.cargoSeenAt ? $t("cargo-seen", { time: relativeTime(participant.cargoSeenAt) }) : $t("no-cargo") }}</p>
              <p v-if="participant.otherProjects.length" class="text-xs text-muted-foreground">
                {{ $t("colonisation.also-in", { projects: participant.otherProjects.map((p) => p.name).join(", ") }) }}
              </p>
            </li>
          </ul>
          <p v-else class="text-sm text-muted-foreground">{{ $t("no-participants") }}</p>
          <p class="mt-4 text-xs text-muted-foreground">{{ $t("participants-hint") }}</p>
        </HudPanel>
      </div>
    </div>
  </PageContent>

  <ColonisationProjectDialog v-model:open="editOpen" :project="project" @saved="showProject" />
  <ColonisationCargoCountDialog :open="!!countCarrier" :carrier="countCarrier" @update:open="(value) => !value && (countCarrier = null)" @saved="refresh()" />
  <AdminConfirmDialog v-model="confirmRequest" />
</template>

<script lang="ts" setup>
import { LucideConstruction, LucidePackage, LucideRocket, LucideUsers } from "@lucide/vue";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";

definePageMeta({ middleware: ["members"] });

const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const { $api, $localeRoute } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const route = useRoute();
const colonisationApi = colonisationRepository($api);
const carrierApi = carrierRepository($api);
const { user, isAdmin } = useAuth();
const { message } = useApiError();

const projectId = computed(() => String(route.params.id));
const busy = ref(false);
const editOpen = ref(false);
const hideCovered = ref(false);
const countCarrier = ref<{ id: string; name: string } | null>(null);
const carrierToAdd = ref<string>("");
const confirmRequest = ref<ConfirmRequest | null>(null);

const {
  data: project,
  error,
  refresh,
} = useAsyncData(
  () => `colonisation-project-${projectId.value}`,
  () => colonisationApi.getProject(projectId.value),
  { lazy: true, default: () => null }
);

const live = useLiveProject(
  computed(() => (project.value || !error.value ? projectId.value : null)),
  () => refresh()
);

const { data: myCarriers } = useAsyncData("colonisation-my-carriers", async () => (await carrierApi.getMyCarriers()).filter((carrier) => isCarrierOwner(carrier, user.value)), {
  lazy: true,
  default: () => [] as Carrier[],
});

const notFound = computed(() => getHttpStatus(error.value) === 404);
const pageTitle = computed(() => project.value?.name ?? (notFound.value ? $ts("not-found-title") : "…"));
useHead({ title: () => `${project.value?.name ?? $ts("label")} | Ruehrstaat Squadron` });

const figures = computed(() => {
  const totals = project.value?.totals;
  if (!totals) return [];
  return [
    { layer: "provided", label: $ts("colonisation.provided"), value: totals.provided },
    { layer: "carriers", label: $ts("colonisation.on-carriers"), value: totals.onCarriers },
    { layer: "ships", label: $ts("colonisation.in-ships"), value: totals.inShips },
    { layer: "required", label: $ts("colonisation.required"), value: totals.required },
  ] as const;
});

const resources = computed(() => {
  const all = [...(project.value?.resources ?? [])].sort(compareResources($getLocale()));
  return hideCovered.value ? all.filter((resource) => resource.toBuy > 0) : all;
});

const addableCarriers = computed(() => {
  const joined = new Set((project.value?.carriers ?? []).map((carrier) => carrier.id));
  return (myCarriers.value ?? []).filter((carrier) => !joined.has(carrier.id));
});

function ownsCarrier(carrier: ColonisationCarrier) {
  return isAdmin.value || (!!user.value && carrier.owner?.id === user.value.id);
}

/** What the commander's ship holds of this project's commodities. */
function shipTonnage(userId: string) {
  return (project.value?.resources ?? []).reduce((sum, resource) => sum + (resource.ships.find((ship) => ship.id === userId)?.count ?? 0), 0);
}

const fullFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "short" }));
const relativeFormat = computed(() => new Intl.RelativeTimeFormat($getLocale(), { numeric: "auto" }));

function fullTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : fullFormat.value.format(date);
}

function relativeTime(timestamp: string) {
  const minutes = Math.round((new Date(timestamp).getTime() - Date.now()) / 60_000);
  if (!Number.isFinite(minutes)) return timestamp;
  if (Math.abs(minutes) < 60) return relativeFormat.value.format(minutes, "minute");
  if (Math.abs(minutes) < 48 * 60) return relativeFormat.value.format(Math.round(minutes / 60), "hour");
  return relativeFormat.value.format(Math.round(minutes / 1440), "day");
}

function showProject(saved: ColonisationProject) {
  project.value = saved;
}

/** Runs a change that answers with the project, and shows it. */
async function change(action: () => Promise<ColonisationProject>) {
  busy.value = true;
  try {
    project.value = await action();
  } catch (err) {
    toast.error(message(err));
  } finally {
    busy.value = false;
  }
}

function join() {
  void change(() => colonisationApi.join(projectId.value));
}

function confirmLeave() {
  confirmRequest.value = {
    title: $ts("leave-title"),
    description: $ts("leave-description"),
    confirmLabel: $ts("leave"),
    action: async () => {
      project.value = await colonisationApi.leave(projectId.value);
      return true;
    },
  };
}

async function addCarrier() {
  const id = carrierToAdd.value;
  if (!id) return;
  await change(() => colonisationApi.addCarrier(projectId.value, id));
  carrierToAdd.value = "";
  const added = project.value?.carriers.find((carrier) => carrier.id === id);
  // Its cargo only counts once the hold is known: ask right away.
  if (added && !added.countedAt) countCarrier.value = { id: added.id, name: added.name };
}

function confirmRemoveCarrier(carrier: ColonisationCarrier) {
  confirmRequest.value = {
    title: $ts("remove-carrier", { name: carrier.name }),
    description: $ts("remove-carrier-description"),
    confirmLabel: $ts("remove"),
    destructive: true,
    action: async () => {
      project.value = await colonisationApi.removeCarrier(projectId.value, carrier.id);
      return true;
    },
  };
}

function setStatus(status: ColonisationProjectStatus) {
  void change(() => colonisationApi.updateProject(projectId.value, { status }));
}

function confirmDelete() {
  confirmRequest.value = {
    title: $ts("delete-title"),
    description: $ts("delete-description"),
    confirmLabel: $ts("delete"),
    destructive: true,
    action: async () => {
      await colonisationApi.deleteProject(projectId.value);
      await navigateTo($localeRoute({ name: "colonisation" }));
      return true;
    },
  };
}
</script>
