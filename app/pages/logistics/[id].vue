<template>
  <PageHeader :page-title="pageTitle" :label="typeLabel" :label-code="destination || undefined" back-navigation-name="logistics">
    <template v-if="operation" #readout>
      <HudStat v-if="lead.value !== null" :label="$ts(lead.key)" unit="t" size="lg" :tone="lead.tone" align="end">{{ $tn(lead.value) }}</HudStat>
      <HudStat v-else :label="$ts(lead.key)" :value="$ts('logistics.covered')" size="lg" tone="success" align="end" />
    </template>
    <template v-if="operation" #buttons>
      <Button v-if="!operation.joined" variant="primary" :disabled="busy" @click="join">
        <LucideUserPlus />
        {{ $t("join") }}
      </Button>
      <Button v-else variant="secondary" :disabled="busy" @click="confirmLeave">
        <LucideUserMinus />
        {{ $t("leave") }}
      </Button>
      <DropdownMenu v-if="operation.canEdit || backPhase">
        <DropdownMenuTrigger as-child>
          <Button variant="secondary" size="icon" :aria-label="$ts('manage')">
            <LucideEllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem v-if="operation.canEdit" @select="editOpen = true"><LucidePen />{{ $t("edit") }}</DropdownMenuItem>
          <DropdownMenuItem v-if="backPhase" @select="movePhase(backPhase)"><LucideUndo2 />{{ $t("back-to", { phase: $ts(phaseKey(operation.type, backPhase)) }) }}</DropdownMenuItem>
          <template v-if="operation.canEdit">
            <DropdownMenuItem v-if="operation.status !== 'archived'" @select="setStatus('archived')"><LucideArchive />{{ $t("archive") }}</DropdownMenuItem>
            <DropdownMenuItem v-else @select="setStatus('active')"><LucideArchiveRestore />{{ $t("reopen") }}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="text-destructive focus:text-destructive" @select="confirmDelete"><LucideTrash2 />{{ $t("delete") }}</DropdownMenuItem>
          </template>
        </DropdownMenuContent>
      </DropdownMenu>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div v-if="notFound" class="grid place-items-center gap-4 py-16 text-center">
      <LucideTruck class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="text-muted-foreground">{{ $t("not-found") }}</p>
      <i18n-link :to="{ name: 'logistics' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-operations") }}</i18n-link>
    </div>

    <HudAlert v-else-if="error && !operation" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <div v-else-if="!operation" class="grid gap-6" aria-hidden="true">
      <Skeleton class="h-24 rounded-none" />
      <div class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton class="h-[32rem] rounded-none" />
        <div class="grid gap-6">
          <Skeleton class="h-48 rounded-none" />
          <Skeleton class="h-48 rounded-none" />
        </div>
      </div>
    </div>

    <div v-else class="grid gap-6">
      <!-- Where the operation stands -->
      <HudPanel :title="$ts('phases')" :icon="typeIcon">
        <template #actions>
          <Badge v-if="operation.status === 'archived'" variant="outline">{{ $t("archived") }}</Badge>
          <!-- A square signal lamp in a chip, like the badges beside it -->
          <Badge :variant="live.state.value === 'live' ? 'success' : live.state.value === 'polling' ? 'warning' : 'outline'" :title="$ts(`live.${live.state.value}-hint`)">
            <span class="size-1.5 bg-current" :class="live.state.value === 'live' && 'motion-safe:animate-pulse'" aria-hidden="true" />
            {{ $t(`live.${live.state.value}`) }}
          </Badge>
        </template>
        <LogisticsPhaseTrack :operation="operation" :busy="busy" @move="movePhase" />
      </HudPanel>

      <div class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div class="grid gap-6">
          <LogisticsBriefing :operation="operation" />

          <!-- The trip: the carriers' timetables -->
          <LogisticsRoutes v-if="underway && (hasRoutes || canLinkAnyRoute)" :operation="operation" />

          <!-- Overall -->
          <HudPanel :title="$ts('overview')" :icon="LucidePackage">
            <div class="grid gap-5">
              <LogisticsBar
                :required="operation.totals.required"
                :delivered="operation.totals.delivered"
                :on-carriers="operation.totals.onCarriers"
                :in-ships="operation.totals.inShips"
                :name="operation.name"
              />
              <!-- The figures double as the bar's key. -->
              <div class="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                <div v-for="figure in figures" :key="figure.layer" class="flex items-start gap-2.5">
                  <LogisticsSwatch :layer="figure.layer" class="mt-0.5" />
                  <HudStat :label="figure.label" unit="t">{{ $tn(figure.value) }}</HudStat>
                </div>
              </div>
              <p v-if="operation.totals.room !== null && loading" class="text-xs text-muted-foreground">
                {{ $t(operation.totals.roomUnknown ? "room-unknown" : "room", { room: $tn(operation.totals.room) }) }}
              </p>

              <HudAlert v-if="operation.phase === 'done'" variant="success">{{ $t("done") }}</HudAlert>
              <HudAlert v-else-if="operation.site?.failed" variant="error">{{ $t("failed") }}</HudAlert>

              <p v-if="operation.type === 'colonisation'" class="text-xs text-muted-foreground">
                <template v-if="operation.site">
                  {{ $t("site-seen", { name: siteShortName(operation.site.name) || operation.site.marketId, progress: $tn(operation.site.progress, PERCENT), time: fullTime(operation.site.seenAt) }) }}
                </template>
                <template v-else>{{ $t("no-site") }}</template>
              </p>
              <template v-else-if="sells">
                <p v-if="operation.totals.credits > 0" class="text-sm">
                  {{ $t("earned", { credits: $tn(operation.totals.credits) }) }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ $t("sales-hint", { destination: destination || "–" }) }}
                  <template v-if="!operation.destinationSeen">{{ $t(operation.station ? "destination-unseen" : "destination-missing") }}</template>
                </p>
              </template>
            </div>
          </HudPanel>

          <LogisticsGoalPanel v-if="operation.type === 'community-goal'" :operation="operation" />

          <!-- Commodities -->
          <HudPanel :title="$ts('commodities')" :icon="LucideBoxes">
            <template #actions>
              <label v-if="loading" class="flex items-center gap-2 text-xs text-muted-foreground">
                <input v-model="hideCovered" type="checkbox" class="size-3.5 accent-primary" />
                {{ $t("hide-covered") }}
              </label>
            </template>
            <ul v-if="targets.length" class="divide-y divide-border border-y border-border">
              <LogisticsTargetRow v-for="target in targets" :key="target.commodity" :target="target" :loading="loading" :shared-room="sharedRoom" />
            </ul>
            <p v-else class="text-sm text-muted-foreground">{{ $t(operation.targets.length ? "all-covered" : "no-commodities") }}</p>
          </HudPanel>
        </div>

        <div class="grid gap-6">
          <!-- Facts -->
          <HudPanel :title="$ts('details')" :icon="LucideInfo">
            <dl class="grid gap-3 text-sm">
              <div v-if="destination">
                <dt class="hud-label text-muted-foreground">{{ $t(operation.type === "colonisation" ? "site" : "destination") }}</dt>
                <dd>{{ destination }}</dd>
              </div>
              <div v-if="source">
                <dt class="hud-label text-muted-foreground">{{ $t(operation.type === "mining" ? "mining-spot" : "source") }}</dt>
                <dd>{{ source }}</dd>
              </div>
              <div v-if="operation.windowStart || operation.windowEnd">
                <dt class="hud-label text-muted-foreground">{{ $t(operation.type === "community-goal" ? "deadline" : "window") }}</dt>
                <dd>
                  <template v-if="operation.windowStart">{{ fullTime(operation.windowStart) }}</template>
                  <template v-if="operation.windowStart && operation.windowEnd"> – </template>
                  <template v-if="operation.windowEnd">{{ fullTime(operation.windowEnd) }}</template>
                </dd>
              </div>
              <div v-if="operation.createdBy">
                <dt class="hud-label text-muted-foreground">{{ $t("organiser") }}</dt>
                <dd>CMDR {{ operation.createdBy.cmdrName }}</dd>
              </div>
            </dl>
          </HudPanel>

          <!-- Carriers: where they are and what they trade -->
          <HudPanel :title="$ts('carriers')" :icon="LucideRocket">
            <template #actions>
              <Badge variant="secondary">{{ operation.carriers.length }}</Badge>
            </template>
            <div class="grid gap-4">
              <ul v-if="operation.carriers.length" class="grid gap-3">
                <LogisticsCarrierCard
                  v-for="carrier in operation.carriers"
                  :key="carrier.id"
                  :carrier="carrier"
                  :type="operation.type"
                  :can-manage="ownsCarrier(carrier)"
                  :can-link-route="canLinkRoute(carrier)"
                  :can-remove="ownsCarrier(carrier) || operation.canEdit"
                  :hide-route="underway"
                  @count="countCarrier = { id: carrier.id, name: carrier.name }"
                  @space="spaceCarrier = carrier"
                  @route="routeCarrier = carrier"
                  @remove="confirmRemoveCarrier(carrier)"
                />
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
              <Badge variant="secondary">{{ operation.participants.length }}</Badge>
            </template>
            <ul v-if="operation.participants.length" class="divide-y divide-border">
              <li v-for="participant in operation.participants" :key="participant.id" class="grid gap-0.5 py-2.5">
                <div class="flex items-baseline justify-between gap-3">
                  <span class="truncate font-medium">CMDR {{ participant.cmdrName }}</span>
                  <span class="hud-readout shrink-0 text-xs text-muted-foreground">{{ $tn(shipTonnage(participant.id)) }} t</span>
                </div>
                <p v-if="sells && participant.sold" class="hud-readout text-xs">
                  {{ $t("participant-sold", { count: $tn(participant.sold), credits: $tn(participant.credits) }) }}
                </p>
                <p v-if="participant.goal" class="hud-readout text-xs">
                  {{
                    participant.goal.inTopRank
                      ? $t("participant-goal-top", { count: $tn(participant.goal.contribution), size: participant.goal.topRankSize })
                      : $t("participant-goal", { count: $tn(participant.goal.contribution), band: participant.goal.percentile })
                  }}
                </p>
                <p class="text-xs text-muted-foreground">{{ participant.cargoSeenAt ? $t("cargo-seen", { time: relativeTime(participant.cargoSeenAt) }) : $t("no-cargo") }}</p>
                <p v-if="participant.otherOperations.length" class="text-xs text-muted-foreground">
                  {{ $t("logistics.also-in", { operations: participant.otherOperations.map((op) => op.name).join(", ") }) }}
                </p>
              </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">{{ $t("no-participants") }}</p>
            <p class="mt-4 text-xs text-muted-foreground">{{ $t("participants-hint") }}</p>
          </HudPanel>
        </div>
      </div>
    </div>
  </PageContent>

  <LogisticsOperationDialog v-model:open="editOpen" :operation="operation" @saved="showOperation" />
  <LogisticsCargoCountDialog :open="!!countCarrier" :carrier="countCarrier" @update:open="(value) => !value && (countCarrier = null)" @saved="refresh()" />
  <LogisticsCarrierSpaceDialog :open="!!spaceCarrier" :operation-id="operationId" :carrier="spaceCarrier" @update:open="(value) => !value && (spaceCarrier = null)" @saved="showOperation" />
  <LogisticsCarrierRouteDialog :open="!!routeCarrier" :operation-id="operationId" :carrier="routeCarrier" @update:open="(value) => !value && (routeCarrier = null)" @saved="showOperation" />
  <AdminConfirmDialog v-model="confirmRequest" />
</template>

<script lang="ts" setup>
import { LucideBoxes, LucideInfo, LucidePackage, LucideRocket, LucideUsers } from "@lucide/vue";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";

definePageMeta({ middleware: ["members"] });

const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };

const { $api, $localeRoute } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const route = useRoute();
const logisticsApi = logisticsRepository($api);
const carrierApi = carrierRepository($api);
const { user, isAdmin } = useAuth();
const { message } = useApiError();
const { fullTime, relativeTime } = useTimeFormat();

const operationId = computed(() => String(route.params.id));
const busy = ref(false);
const editOpen = ref(false);
const hideCovered = ref(false);
const countCarrier = ref<{ id: string; name: string } | null>(null);
const spaceCarrier = ref<OperationCarrier | null>(null);
const routeCarrier = ref<OperationCarrier | null>(null);
const carrierToAdd = ref<string>("");
const confirmRequest = ref<ConfirmRequest | null>(null);

const {
  data: operation,
  error,
  refresh,
} = useAsyncData(
  () => `logistics-operation-${operationId.value}`,
  () => logisticsApi.getOperation(operationId.value),
  { lazy: true, default: () => null }
);

const live = useLiveOperation(
  computed(() => (operation.value || !error.value ? operationId.value : null)),
  () => refresh()
);

const { data: myCarriers } = useAsyncData("logistics-my-carriers", async () => (await carrierApi.getMyCarriers()).filter((carrier) => isCarrierOwner(carrier, user.value)), {
  lazy: true,
  default: () => [] as Carrier[],
});

const notFound = computed(() => getHttpStatus(error.value) === 404);
const pageTitle = computed(() => operation.value?.name ?? (notFound.value ? $ts("not-found-title") : "…"));
const typeLabel = computed(() => (operation.value ? $ts(`logistics.type.${operation.value.type}.name`) : $ts("label")));
const typeIcon = computed(() => OPERATION_TYPE_INFO[operation.value?.type ?? "event"].icon);
useHead({ title: () => `${operation.value?.name ?? $ts("label")} | Ruehrstaat Squadron` });

const destination = computed(() => {
  const op = operation.value;
  if (!op) return "";
  if (op.type === "colonisation") return placeName(op.site?.name ?? op.station, op.site?.system || op.system);
  return placeName(op.station, op.system);
});
const source = computed(() => (operation.value ? placeName(operation.value.sourceStation, operation.value.sourceSystem) : ""));

/** Sales at the destination count as delivered. */
const sells = computed(() => !!operation.value && OPERATION_TYPE_INFO[operation.value.type].sells);
/** Planning or loading: the operation still takes cargo on. */
const loading = computed(() => operation.value?.phase === "planning" || operation.value?.phase === "loading");
const lead = computed(() => (operation.value ? headline(operation.value) : { key: "logistics.headline.to-buy", value: null, tone: "default" as const }));
const backPhase = computed(() => (operation.value?.canMovePhase && operation.value.status === "active" ? previousPhase(operation.value) : null));
/** Underway, the carriers' linked timetables show in full. */
const underway = computed(() => operation.value?.phase === "underway");
const hasRoutes = computed(() => !!operation.value?.carriers.some((carrier) => carrier.route));
/** Without a route yet, those who can link one learn where. */
const canLinkAnyRoute = computed(() => !!operation.value?.carriers.some(canLinkRoute));
/** Several "as much as possible" commodities share the room; their rows then say so instead of a number. */
const sharedRoom = computed(() => (operation.value?.targets.filter((target) => target.fill).length ?? 0) > 1);

const figures = computed(() => {
  const op = operation.value;
  if (!op) return [];
  const { totals } = op;
  return [
    { layer: "delivered", label: $ts(deliveredKey(op.type)), value: totals.delivered },
    { layer: "carriers", label: $ts("logistics.on-carriers"), value: totals.onCarriers },
    { layer: "ships", label: $ts("logistics.in-ships"), value: totals.inShips },
    { layer: "required", label: $ts("logistics.required"), value: totals.required },
  ] as const;
});

const targets = computed(() => {
  const all = [...(operation.value?.targets ?? [])].sort(compareTargets($getLocale()));
  return hideCovered.value && loading.value ? all.filter((target) => target.toBuy > 0) : all;
});

const addableCarriers = computed(() => {
  const joined = new Set((operation.value?.carriers ?? []).map((carrier) => carrier.id));
  return (myCarriers.value ?? []).filter((carrier) => !joined.has(carrier.id));
});

function ownsCarrier(carrier: OperationCarrier) {
  return isAdmin.value || (!!user.value && carrier.owner?.id === user.value.id);
}

/** Its owner, an admin or the operation's creator links the carrier's timetable. */
function canLinkRoute(carrier: OperationCarrier) {
  return ownsCarrier(carrier) || !!operation.value?.canEdit;
}

/** What the commander's ship holds of this operation's commodities. */
function shipTonnage(userId: string) {
  return (operation.value?.targets ?? []).reduce((sum, target) => sum + (target.ships.find((ship) => ship.id === userId)?.count ?? 0), 0);
}

function showOperation(saved: LogisticsOperation) {
  operation.value = saved;
}

/** Runs a change that answers with the operation, and shows it. */
async function change(action: () => Promise<LogisticsOperation>) {
  busy.value = true;
  try {
    operation.value = await action();
  } catch (err) {
    toast.error(message(err));
  } finally {
    busy.value = false;
  }
}

function join() {
  void change(() => logisticsApi.join(operationId.value));
}

function confirmLeave() {
  confirmRequest.value = {
    title: $ts("leave-title"),
    description: $ts("leave-description"),
    confirmLabel: $ts("leave"),
    action: async () => {
      operation.value = await logisticsApi.leave(operationId.value);
      return true;
    },
  };
}

function movePhase(phase: OperationPhase) {
  void change(() => logisticsApi.movePhase(operationId.value, phase));
}

async function addCarrier() {
  const id = carrierToAdd.value;
  if (!id) return;
  await change(() => logisticsApi.addCarrier(operationId.value, id));
  carrierToAdd.value = "";
  const added = operation.value?.carriers.find((carrier) => carrier.id === id);
  // Its cargo only counts once the hold is known: ask right away.
  if (added && !added.countedAt) countCarrier.value = { id: added.id, name: added.name };
}

function confirmRemoveCarrier(carrier: OperationCarrier) {
  confirmRequest.value = {
    title: $ts("logistics-carrier.remove", { name: carrier.name }),
    description: $ts("remove-carrier-description"),
    confirmLabel: $ts("remove"),
    destructive: true,
    action: async () => {
      operation.value = await logisticsApi.removeCarrier(operationId.value, carrier.id);
      return true;
    },
  };
}

function setStatus(status: OperationStatus) {
  void change(() => logisticsApi.updateOperation(operationId.value, { status }));
}

function confirmDelete() {
  confirmRequest.value = {
    title: $ts("delete-title"),
    description: $ts("delete-description"),
    confirmLabel: $ts("delete"),
    destructive: true,
    action: async () => {
      await logisticsApi.deleteOperation(operationId.value);
      await navigateTo($localeRoute({ name: "logistics" }));
      return true;
    },
  };
}
</script>
