<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-h-[92dvh] max-w-2xl overflow-y-auto">
      <DialogHeader>
        <HudSectionLabel>{{ $t("logistics.operation.label") }}</HudSectionLabel>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription>{{ step === "type" ? $t("logistics.operation.choose-type-hint") : $t(`logistics.type.${type}.description`) }}</DialogDescription>
      </DialogHeader>

      <!-- Step 1: what kind of operation -->
      <div v-if="step === 'type'" role="radiogroup" :aria-label="$ts('logistics.operation.choose-type')" class="grid gap-3 sm:grid-cols-2">
        <button
          v-for="option in OPERATION_TYPES"
          :key="option"
          type="button"
          role="radio"
          :aria-checked="type === option"
          class="group grid content-start gap-1.5 border border-border p-4 text-left transition-colors hover:border-primary hover:bg-muted focus-visible:border-highlight focus-visible:outline-none"
          @click="pickType(option)"
        >
          <span class="flex items-center gap-2 font-medium">
            <component :is="OPERATION_TYPE_INFO[option].icon" class="size-4 shrink-0 text-highlight" aria-hidden="true" />
            {{ $t(`logistics.type.${option}.name`) }}
          </span>
          <span class="text-xs text-muted-foreground">{{ $t(`logistics.type.${option}.example`) }}</span>
        </button>
      </div>

      <!-- Step 2: that type's details -->
      <form v-else class="grid gap-5" novalidate @submit.prevent="save">
        <Tabs v-if="info.site" v-model="source">
          <TabsList class="w-full">
            <TabsTrigger value="site" class="flex-1">{{ $t("logistics.operation.from-site") }}</TabsTrigger>
            <TabsTrigger value="manual" class="flex-1">{{ $t("logistics.operation.by-hand") }}</TabsTrigger>
          </TabsList>

          <TabsContent value="site" class="mt-4 grid gap-3">
            <p class="text-xs text-muted-foreground">{{ $t("logistics.operation.from-site-hint") }}</p>
            <div v-if="sitesLoading" class="grid gap-2" aria-hidden="true">
              <Skeleton v-for="n in 3" :key="n" class="h-16 rounded-none" />
            </div>
            <p v-else-if="!sites.length" class="border border-dashed border-border p-4 text-sm text-muted-foreground">{{ $t("logistics.operation.no-sites") }}</p>
            <div v-else role="radiogroup" :aria-label="$ts('logistics.operation.from-site')" class="grid max-h-72 gap-2 overflow-y-auto">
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
                  <span>{{ $tc("logistics.operation.site-commodities", site.commodities) }}</span>
                  <span v-if="site.operations.length">{{ $t("logistics.also-in", { operations: site.operations.map((op) => op.name).join(", ") }) }}</span>
                </span>
              </button>
            </div>
          </TabsContent>

          <TabsContent value="manual" class="mt-4 grid gap-3">
            <p class="text-xs text-muted-foreground">{{ $t("logistics.operation.by-hand-hint") }}</p>
            <LogisticsAmounts v-model="targets" id-prefix="operation-requirement" />
          </TabsContent>
        </Tabs>

        <!-- Community goal: one a member's app reported, or typed in below -->
        <fieldset v-if="type === 'community-goal'" class="grid gap-3">
          <legend class="hud-label mb-1 text-muted-foreground">{{ $t("logistics.operation.goal") }}</legend>
          <p class="text-xs text-muted-foreground">{{ $t("logistics.operation.goal-hint") }}</p>
          <div v-if="goalsLoading" class="grid gap-2" aria-hidden="true">
            <Skeleton v-for="n in 2" :key="n" class="h-16 rounded-none" />
          </div>
          <p v-else-if="!goals.length" class="border border-dashed border-border p-4 text-sm text-muted-foreground">{{ $t("logistics.operation.no-goals") }}</p>
          <div v-else role="radiogroup" :aria-label="$ts('logistics.operation.goal')" class="grid max-h-72 gap-2 overflow-y-auto">
            <button
              v-for="goal in goals"
              :key="goal.id"
              type="button"
              role="radio"
              :aria-checked="goalId === goal.id"
              class="grid gap-1 border p-3 text-left transition-colors hover:bg-muted"
              :class="goalId === goal.id ? 'border-primary bg-primary/10' : 'border-border'"
              @click="pickGoal(goal)"
            >
              <span class="flex items-baseline justify-between gap-3">
                <span class="truncate font-medium">{{ goal.title }}</span>
                <span v-if="goal.tierReached" class="hud-readout shrink-0 text-xs text-highlight">{{ goal.tierReached }}</span>
              </span>
              <span class="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                <span>{{ [goal.station, goal.system].filter(Boolean).join(" · ") || "–" }}</span>
                <span v-if="goal.complete">{{ $t("logistics.goal.complete") }}</span>
                <span v-else-if="goal.expiry">{{ $t(isPast(goal.expiry) ? "logistics.goal.ended" : "logistics.goal.ends", { time: relativeTime(goal.expiry) }) }}</span>
                <span v-if="goal.mine">{{ $t("logistics.goal.mine", { count: $tn(goal.mine.contribution) }) }}</span>
                <span v-if="goal.operations.length">{{ $t("logistics.also-in", { operations: goal.operations.map((op) => op.name).join(", ") }) }}</span>
              </span>
            </button>
            <button
              type="button"
              role="radio"
              :aria-checked="goalId === null"
              class="border p-3 text-left text-sm transition-colors hover:bg-muted"
              :class="goalId === null ? 'border-primary bg-primary/10' : 'border-border'"
              @click="goalId = null"
            >
              {{ $t("logistics.operation.no-goal") }}
            </button>
          </div>
        </fieldset>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="grid gap-2" :class="!info.site && 'sm:col-span-2'">
            <Label for="operation-name">{{ $t("logistics.operation.name") }}</Label>
            <Input id="operation-name" v-model="name" maxlength="120" autocomplete="off" :placeholder="namePlaceholder" :aria-invalid="!!nameError || undefined" />
            <p v-if="nameError" class="text-xs text-destructive">{{ nameError }}</p>
          </div>
          <div v-if="info.site" class="grid gap-2">
            <Label for="operation-system">{{ $t("logistics.operation.system") }}</Label>
            <Input id="operation-system" v-model="system" maxlength="128" autocomplete="off" :placeholder="selectedSite?.system" />
          </div>
        </div>

        <fieldset v-if="info.destination" class="grid gap-3">
          <legend class="hud-label mb-1 text-muted-foreground">{{ $t(type === "community-goal" ? "logistics.operation.goal-station" : "logistics.operation.destination") }}</legend>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-2">
              <Label for="operation-station">{{ $t("logistics.operation.station") }}</Label>
              <Input id="operation-station" v-model="station" maxlength="128" autocomplete="off" :placeholder="$ts(`logistics.type.${type}.station-placeholder`)" />
            </div>
            <div class="grid gap-2">
              <Label for="operation-destination-system">{{ $t("logistics.operation.system") }}</Label>
              <Input id="operation-destination-system" v-model="system" maxlength="128" autocomplete="off" :placeholder="$ts(`logistics.type.${type}.system-placeholder`)" />
            </div>
          </div>
          <p class="text-xs text-muted-foreground">{{ $t("logistics.operation.destination-hint") }}</p>
        </fieldset>

        <fieldset v-if="info.source" class="grid gap-3">
          <legend class="hud-label mb-1 text-muted-foreground">{{ $t(type === "mining" ? "logistics.operation.mining-spot" : "logistics.operation.source") }}</legend>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-2">
              <Label for="operation-source-station">{{ $t(type === "mining" ? "logistics.operation.ring" : "logistics.operation.station") }}</Label>
              <Input id="operation-source-station" v-model="sourceStation" maxlength="128" autocomplete="off" />
            </div>
            <div class="grid gap-2">
              <Label for="operation-source-system">{{ $t("logistics.operation.system") }}</Label>
              <Input id="operation-source-system" v-model="sourceSystem" maxlength="128" autocomplete="off" />
            </div>
          </div>
        </fieldset>

        <fieldset v-if="info.window" class="grid gap-3">
          <legend class="hud-label mb-1 text-muted-foreground">{{ $t(info.window === "end" ? "logistics.operation.deadline" : "logistics.operation.window") }}</legend>
          <div class="grid gap-4 sm:grid-cols-2">
            <div v-if="info.window === 'range'" class="grid gap-2">
              <Label for="operation-window-start">{{ $t("logistics.operation.window-start") }}</Label>
              <Input id="operation-window-start" v-model="windowStart" type="datetime-local" />
            </div>
            <div class="grid gap-2">
              <Label for="operation-window-end">{{ $t(info.window === "end" ? "logistics.operation.expires" : "logistics.operation.window-end") }}</Label>
              <Input id="operation-window-end" v-model="windowEnd" type="datetime-local" :aria-invalid="!!windowError || undefined" />
            </div>
          </div>
          <p v-if="windowError" class="text-xs text-destructive">{{ windowError }}</p>
          <p v-else class="text-xs text-muted-foreground">{{ $t("logistics.operation.window-hint") }}</p>
        </fieldset>

        <div v-if="!info.site" class="grid gap-2">
          <p class="hud-label text-muted-foreground">{{ $t("logistics.operation.commodities") }}</p>
          <p v-if="info.fill" class="text-xs text-muted-foreground">{{ $t("logistics.operation.fill-hint") }}</p>
          <LogisticsAmounts v-model="targets" id-prefix="operation-target" :allow-fill="info.fill" />
        </div>

        <div class="grid gap-2">
          <Label for="operation-notes">{{ $t("logistics.operation.notes") }}</Label>
          <textarea
            id="operation-notes"
            v-model="notes"
            rows="3"
            maxlength="4000"
            class="w-full border-0 border-b border-l-2 border-input bg-muted/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-highlight focus-visible:bg-muted focus-visible:outline-none"
            :placeholder="$ts(`logistics.type.${type}.notes-placeholder`)"
          />
        </div>

        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button v-if="!operation" type="button" variant="ghost" class="sm:mr-auto" :disabled="busy" @click="step = 'type'">
            <LucideArrowLeft />
            {{ $t("logistics.operation.other-type") }}
          </Button>
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ operation ? $t("common.save") : $t("logistics.operation.create") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
// Create an operation, or change one. Creating starts with its type; each type then asks only
// for what it needs. Colonisation operations come from a construction site someone's desktop
// app has seen (the site's numbers then follow the game), or with the requirements typed in.
const props = defineProps<{ operation: LogisticsOperation | null }>();
const emit = defineEmits<{ saved: [operation: LogisticsOperation] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const logisticsApi = logisticsRepository($api);
const { message } = useApiError();
const { relativeTime, isPast } = useTimeFormat();

const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const step = ref<"type" | "details">("type");
const type = ref<OperationType>("event");
const source = ref<"site" | "manual">("site");
const sites = ref<ConstructionSiteSummary[]>([]);
const sitesLoading = ref(false);
const siteMarketId = ref<string | null>(null);
const goals = ref<CommunityGoalSummary[]>([]);
const goalsLoading = ref(false);
const goalId = ref<number | null>(null);
const targets = ref<CommodityAmount[]>([]);
const name = ref("");
const system = ref("");
const station = ref("");
const sourceSystem = ref("");
const sourceStation = ref("");
const windowStart = ref("");
const windowEnd = ref("");
const notes = ref("");
const busy = ref(false);
const nameError = ref<string | null>(null);
const windowError = ref<string | null>(null);
const formError = ref<string | null>(null);

const info = computed(() => OPERATION_TYPE_INFO[type.value]);
const selectedSite = computed(() => sites.value.find((site) => site.marketId === siteMarketId.value) ?? null);
const selectedGoal = computed(() => (type.value === "community-goal" ? (goals.value.find((goal) => goal.id === goalId.value) ?? null) : null));
const namePlaceholder = computed(() => {
  if (info.value.site && source.value === "site" && selectedSite.value) return siteShortName(selectedSite.value.name);
  if (selectedGoal.value) return selectedGoal.value.title;
  return $ts(`logistics.type.${type.value}.name-placeholder`);
});
const title = computed(() => {
  if (props.operation) return $ts("logistics.operation.edit");
  if (step.value === "type") return $ts("logistics.operation.choose-type");
  return $ts("logistics.operation.create-type", { type: $ts(`logistics.type.${type.value}.name`) });
});

watch(open, (isOpen) => {
  if (!isOpen) return;
  const op = props.operation;
  step.value = op ? "details" : "type";
  type.value = op?.type ?? "event";
  name.value = op?.name ?? "";
  system.value = op?.system ?? "";
  station.value = op?.station ?? "";
  sourceSystem.value = op?.sourceSystem ?? "";
  sourceStation.value = op?.sourceStation ?? "";
  windowStart.value = toLocalInput(op?.windowStart ?? null);
  windowEnd.value = toLocalInput(op?.windowEnd ?? null);
  notes.value = op?.notes ?? "";
  siteMarketId.value = op?.siteMarketId ?? null;
  goalId.value = op?.goalId ?? null;
  source.value = op && op.type === "colonisation" && !op.siteMarketId ? "manual" : "site";
  targets.value = op && !op.siteMarketId ? op.targets.map((target) => ({ commodity: target.commodity, amount: target.fill ? 0 : target.required, fill: target.fill })) : [];
  nameError.value = windowError.value = formError.value = null;
  if (op?.type === "colonisation") void loadSites();
  if (op?.type === "community-goal") void loadGoals();
});

function pickType(option: OperationType) {
  type.value = option;
  step.value = "details";
  formError.value = null;
  if (OPERATION_TYPE_INFO[option].site) void loadSites();
  if (option === "community-goal") void loadGoals();
}

/** Takes the goal's station, system and end; they can still be changed. */
function pickGoal(goal: CommunityGoalSummary) {
  goalId.value = goal.id;
  station.value = goal.station;
  system.value = goal.system;
  if (goal.expiry) windowEnd.value = toLocalInput(goal.expiry);
}

async function loadGoals() {
  goalsLoading.value = true;
  try {
    goals.value = await logisticsApi.listGoals();
    // A new operation starts from the first running goal no operation delivers to yet.
    if (!props.operation && goalId.value === null) {
      const open = goals.value.find((goal) => !goal.complete && !goal.operations.length && !(goal.expiry && isPast(goal.expiry)));
      if (open) pickGoal(open);
    }
  } catch (error) {
    formError.value = message(error);
  } finally {
    goalsLoading.value = false;
  }
}

async function loadSites() {
  sitesLoading.value = true;
  try {
    sites.value = await logisticsApi.listSites();
    // A new operation starts from the site seen last, if no operation has it yet.
    if (!props.operation && !siteMarketId.value) siteMarketId.value = sites.value.find((site) => !site.operations.length && !site.complete)?.marketId ?? null;
    if (!sites.value.length && !props.operation) source.value = "manual";
  } catch (error) {
    formError.value = message(error);
  } finally {
    sitesLoading.value = false;
  }
}

function targetInputs(): OperationTargetInput[] | null {
  const valid = targets.value.length > 0 && targets.value.every((row) => row.fill || (validAmount(row.amount) && row.amount > 0));
  if (!valid) {
    formError.value = $ts(info.value.fill ? "logistics.operation.targets-needed-fill" : "logistics.operation.targets-needed");
    return null;
  }
  return targets.value.map((row) => (row.fill ? { commodity: row.commodity, fill: true } : { commodity: row.commodity, required: row.amount }));
}

function windowInput(): OperationWindowInput | null | undefined {
  if (!info.value.window) return undefined;
  const start = info.value.window === "range" ? fromLocalInput(windowStart.value) : null;
  const end = fromLocalInput(windowEnd.value);
  if (start && end && new Date(end) <= new Date(start)) {
    windowError.value = $ts("logistics.operation.window-order");
    return null;
  }
  return { start, end };
}

function body(): CreateOperationBody | null {
  const values: CreateOperationBody = { type: type.value, name: name.value.trim(), system: system.value.trim(), notes: notes.value.trim() };
  if (info.value.site && source.value === "site") {
    if (!siteMarketId.value) {
      formError.value = $ts("logistics.operation.pick-site");
      return null;
    }
    return { ...values, siteMarketId: siteMarketId.value };
  }
  const inputs = targetInputs();
  if (!inputs) return null;
  if (!values.name && !selectedGoal.value) {
    nameError.value = $ts("logistics.operation.name-needed");
    return null;
  }
  const window = windowInput();
  if (window === null) return null;
  return {
    ...values,
    station: info.value.destination ? station.value.trim() : "",
    sourceSystem: info.value.source ? sourceSystem.value.trim() : "",
    sourceStation: info.value.source ? sourceStation.value.trim() : "",
    window,
    targets: inputs,
    ...(type.value === "community-goal" && goalId.value !== null ? { goalId: goalId.value } : {}),
  };
}

async function save() {
  nameError.value = windowError.value = formError.value = null;
  const values = body();
  if (!values) return;
  busy.value = true;
  try {
    let saved: LogisticsOperation;
    if (props.operation) {
      const { type: _type, name: newName, siteMarketId: site, ...rest } = values;
      const update: UpdateOperationBody = { ...rest };
      // An empty name keeps the current one; a site operation left nameless takes the site's.
      if (newName) update.name = newName;
      if (info.value.site) update.siteMarketId = site ?? "";
      if (type.value === "community-goal") update.goalId = goalId.value ?? 0;
      saved = await logisticsApi.updateOperation(props.operation.id, update);
    } else {
      saved = await logisticsApi.createOperation(values);
    }
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    if (isApiError(error, "LG1002")) nameError.value = message(error);
    else if (isApiError(error, "LG1009")) windowError.value = message(error);
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
