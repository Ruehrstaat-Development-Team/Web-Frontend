<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <HudSectionLabel>{{ $t("colonisation.project.label") }}</HudSectionLabel>
        <DialogTitle>{{ project ? $t("colonisation.project.edit") : $t("colonisation.project.create") }}</DialogTitle>
        <DialogDescription>{{ $t("colonisation.project.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="save">
        <Tabs v-model="source">
          <TabsList class="w-full">
            <TabsTrigger value="site" class="flex-1">{{ $t("colonisation.project.from-site") }}</TabsTrigger>
            <TabsTrigger value="manual" class="flex-1">{{ $t("colonisation.project.by-hand") }}</TabsTrigger>
          </TabsList>

          <TabsContent value="site" class="mt-4 grid gap-3">
            <p class="text-xs text-muted-foreground">{{ $t("colonisation.project.from-site-hint") }}</p>
            <div v-if="sitesLoading" class="grid gap-2" aria-hidden="true">
              <Skeleton v-for="n in 3" :key="n" class="h-16 rounded-none" />
            </div>
            <p v-else-if="!sites.length" class="border border-dashed border-border p-4 text-sm text-muted-foreground">{{ $t("colonisation.project.no-sites") }}</p>
            <div v-else role="radiogroup" :aria-label="$ts('colonisation.project.from-site')" class="grid max-h-72 gap-2 overflow-y-auto">
              <button
                v-for="site in sites"
                :key="site.marketId"
                type="button"
                role="radio"
                :aria-checked="siteMarketId === site.marketId"
                class="grid gap-1 border p-3 text-left transition-colors hover:bg-muted"
                :class="siteMarketId === site.marketId ? 'border-primary bg-primary/10' : 'border-border'"
                @click="siteMarketId = site.marketId"
              >
                <span class="flex items-baseline justify-between gap-3">
                  <span class="truncate font-medium">{{ siteShortName(site.name) || site.marketId }}</span>
                  <span class="hud-readout shrink-0 text-xs text-highlight">{{ $tn(site.progress, PERCENT) }}</span>
                </span>
                <span class="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>{{ site.system || "–" }}</span>
                  <span>{{ $tc("colonisation.project.site-commodities", site.commodities) }}</span>
                  <span v-if="site.projects.length">{{ $t("colonisation.also-in", { projects: site.projects.map((p) => p.name).join(", ") }) }}</span>
                </span>
              </button>
            </div>
          </TabsContent>

          <TabsContent value="manual" class="mt-4 grid gap-3">
            <p class="text-xs text-muted-foreground">{{ $t("colonisation.project.by-hand-hint") }}</p>
            <ColonisationAmounts v-model="requirements" id-prefix="project-requirement" />
          </TabsContent>
        </Tabs>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="grid gap-2">
            <Label for="colonisation-project-name">{{ $t("colonisation.project.name") }}</Label>
            <Input id="colonisation-project-name" v-model="name" maxlength="120" autocomplete="off" :placeholder="namePlaceholder" :aria-invalid="!!nameError || undefined" />
            <p v-if="nameError" class="text-xs text-destructive">{{ nameError }}</p>
          </div>
          <div class="grid gap-2">
            <Label for="colonisation-project-system">{{ $t("colonisation.project.system") }}</Label>
            <Input id="colonisation-project-system" v-model="system" maxlength="120" autocomplete="off" :placeholder="selectedSite?.system" />
          </div>
        </div>

        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ project ? $t("common.save") : $t("colonisation.project.create") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
// Create a project, or change one: from a construction site someone's desktop app has seen
// (the site's numbers then follow the game), or with the requirements typed in.
const props = defineProps<{ project: ColonisationProject | null }>();
const emit = defineEmits<{ saved: [project: ColonisationProject] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const colonisationApi = colonisationRepository($api);
const { message } = useApiError();

const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const source = ref<"site" | "manual">("site");
const sites = ref<ConstructionSiteSummary[]>([]);
const sitesLoading = ref(false);
const siteMarketId = ref<string | null>(null);
const requirements = ref<CommodityAmount[]>([]);
const name = ref("");
const system = ref("");
const busy = ref(false);
const nameError = ref<string | null>(null);
const formError = ref<string | null>(null);

const selectedSite = computed(() => sites.value.find((site) => site.marketId === siteMarketId.value) ?? null);
const namePlaceholder = computed(() => (source.value === "site" && selectedSite.value ? siteShortName(selectedSite.value.name) : ""));

watch(open, async (isOpen) => {
  if (!isOpen) return;
  const project = props.project;
  source.value = project && !project.siteMarketId ? "manual" : "site";
  siteMarketId.value = project?.siteMarketId ?? null;
  requirements.value = project && !project.siteMarketId ? project.resources.map((resource) => ({ commodity: resource.commodity, amount: resource.required })) : [];
  name.value = project?.name ?? "";
  system.value = project?.system ?? "";
  nameError.value = formError.value = null;

  sitesLoading.value = true;
  try {
    sites.value = await colonisationApi.listSites();
    // A new project starts from the site seen last, if no project has it yet.
    if (!project && !siteMarketId.value) siteMarketId.value = sites.value.find((site) => !site.projects.length && !site.complete)?.marketId ?? null;
    if (!sites.value.length && !project) source.value = "manual";
  } catch (error) {
    formError.value = message(error);
  } finally {
    sitesLoading.value = false;
  }
});

function body(): CreateColonisationProjectBody | null {
  if (source.value === "site") {
    if (!siteMarketId.value) {
      formError.value = $ts("colonisation.project.pick-site");
      return null;
    }
    return { name: name.value.trim(), system: system.value.trim(), siteMarketId: siteMarketId.value };
  }
  if (!requirements.value.length || !requirements.value.every((row) => validAmount(row.amount) && row.amount > 0)) {
    formError.value = $ts("colonisation.project.requirements-needed");
    return null;
  }
  if (!name.value.trim()) {
    nameError.value = $ts("colonisation.project.name-needed");
    return null;
  }
  return { name: name.value.trim(), system: system.value.trim(), resources: requirements.value.map((row) => ({ commodity: row.commodity, required: row.amount })) };
}

async function save() {
  nameError.value = formError.value = null;
  const values = body();
  if (!values) return;
  busy.value = true;
  try {
    let saved: ColonisationProject;
    if (props.project) {
      const update: UpdateColonisationProjectBody = { system: values.system, siteMarketId: values.siteMarketId ?? "" };
      // An empty name keeps the current one; a site project left nameless takes the site's.
      if (values.name) update.name = values.name;
      if (values.resources) update.resources = values.resources;
      saved = await colonisationApi.updateProject(props.project.id, update);
    } else {
      saved = await colonisationApi.createProject(values);
    }
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    if (isApiError(error, "CO1002")) nameError.value = message(error);
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
