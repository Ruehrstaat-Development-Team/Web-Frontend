<template>
  <PageHeader :page-title="pageTitle" :label="carrierLabel" :label-code="timetable?.carrier.callsign" back-navigation-name="timetable">
    <template v-if="timetable && end" #readout>
      <HudStat :label="$ts('arrival-at', { system: end.name })" size="lg" :tone="arrivalTone" align="end" :hint="arrivalHint">
        {{ arrivalValue }}
      </HudStat>
    </template>
    <template v-if="timetable?.canEdit" #buttons>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="secondary" size="icon" :aria-label="$ts('manage')">
            <LucideEllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="importOpen = true"><LucideFileUp />{{ $t("reimport") }}</DropdownMenuItem>
          <DropdownMenuItem v-if="timetable.status === 'active'" @select="setStatus('archived')"><LucideArchive />{{ $t("archive") }}</DropdownMenuItem>
          <DropdownMenuItem v-else-if="timetable.status === 'archived'" @select="setStatus('active')"><LucideArchiveRestore />{{ $t("reopen") }}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="text-destructive focus:text-destructive" @select="confirmDelete"><LucideTrash2 />{{ $t("delete") }}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div v-if="notFound" class="grid place-items-center gap-4 py-16 text-center">
      <LucideTrainTrack class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="text-muted-foreground">{{ $t("not-found") }}</p>
      <i18n-link :to="{ name: 'timetable' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-board") }}</i18n-link>
    </div>

    <HudAlert v-else-if="error && !timetable" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <div v-else-if="!timetable" class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-hidden="true">
      <Skeleton class="h-[32rem] rounded-none" />
      <div class="grid gap-6">
        <Skeleton class="h-48 rounded-none" />
        <Skeleton class="h-32 rounded-none" />
      </div>
    </div>

    <div v-else class="grid gap-6">
      <HudAlert v-if="timetable.status === 'replaced'" variant="info" :title="$ts('replaced-title')">{{ $t("replaced") }}</HudAlert>
      <HudAlert v-else-if="timetable.status === 'archived'" variant="info" :title="$ts('archived-title')">{{ $t("archived") }}</HudAlert>

      <div class="grid items-start gap-6 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div class="grid gap-6">
          <TimetableNotices :timetable="timetable" @changed="show" />

          <HudPanel :title="$ts('journey')" :icon="LucideTrainTrack" rail>
            <template #actions>
              <TimetableLive :state="live.state.value" />
            </template>

            <!-- Where the carrier stands; how far it got shows on the line -->
            <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pb-3">
              <p v-if="status" class="flex min-w-0 items-center gap-2 text-sm" :class="status.tone">
                <span v-if="status.pulse" class="size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
                {{ status.text }}
              </p>
              <span v-else />
              <Button variant="tertiary" size="sm" class="h-6 px-0" :aria-pressed="expanded" @click="expanded = !expanded">
                <LucideChevronsUpDown />
                {{ $t(expanded ? "collapse-all" : "expand-all") }}
              </Button>
            </div>

            <TimetableJourney :timetable="timetable" :expanded="expanded" @edit="editStop" />
          </HudPanel>
        </div>

        <div class="grid gap-6">
          <!-- The route and how long jumps take right now -->
          <HudPanel :title="$ts('route')" :icon="LucideRoute">
            <dl class="grid grid-cols-2 gap-x-6 gap-y-4">
              <div class="col-span-2">
                <dt class="hud-label text-muted-foreground">{{ $t("distance") }}</dt>
                <dd class="hud-readout mt-1">{{ $tn(Math.round(distanceMade)) }} / {{ $tn(Math.round(timetable.distance)) }} ly</dd>
              </div>
              <div>
                <dt class="hud-label text-muted-foreground">{{ $t("jumps") }}</dt>
                <dd class="hud-readout mt-1">{{ $tn(jumpsMade) }} / {{ $tn(timetable.jumps) }}</dd>
              </div>
              <div>
                <dt class="hud-label text-muted-foreground">{{ $t("tritium") }}</dt>
                <dd class="hud-readout mt-1">{{ $tn(timetable.tritiumUsed) }} t</dd>
              </div>
            </dl>
            <HudDivider class="my-5">{{ $t("jump-times") }}</HudDivider>
            <dl class="grid gap-4">
              <div>
                <dt class="hud-label text-muted-foreground">{{ $t("countdown-now") }}</dt>
                <dd class="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <span class="hud-readout text-lg" :class="timetable.countdown.high ? 'text-warning' : 'text-highlight'">≈ {{ formatDuration(timetable.countdown.now) }}</span>
                  <Badge v-if="timetable.countdown.high" variant="warning">{{ $t("high-load") }}</Badge>
                </dd>
                <dd class="mt-1 text-xs text-muted-foreground">{{ countdownHint }}</dd>
              </div>
              <div>
                <dt class="hud-label text-muted-foreground">{{ $t("turnaround") }}</dt>
                <dd class="hud-readout mt-1">≈ {{ formatDuration(timetable.turnaround) }}</dd>
                <dd class="mt-1 text-xs text-muted-foreground">{{ $t("turnaround-hint") }}</dd>
              </div>
            </dl>
            <div class="mt-5 grid gap-1 text-xs text-muted-foreground">
              <a
                v-if="timetable.spanshJob"
                :href="spanshLink(timetable.spanshJob)"
                target="_blank"
                rel="noopener noreferrer"
                class="flex w-fit items-center gap-1.5 font-medium text-highlight hover:underline"
              >
                <LucideExternalLink class="size-3.5" aria-hidden="true" />
                {{ $t("on-spansh") }}
              </a>
              <p>{{ $t("timetable.time-zone", { zone }) }}</p>
            </div>
          </HudPanel>

          <!-- Owner only: spansh counts the fuel depot alone -->
          <HudPanel v-if="timetable.restock" :title="$ts('restock')" :icon="LucideFuel">
            <template #actions>
              <Badge variant="outline"><LucideEyeOff aria-hidden="true" />{{ $t("only-you") }}</Badge>
            </template>
            <p v-if="!timetable.restock.stops" class="text-sm text-muted-foreground">{{ $t("restock-none") }}</p>
            <div v-else class="grid gap-3">
              <p class="text-sm">{{ $tc("restock-summary", { count: timetable.restock.stops, amount: $tn(timetable.restock.amount) }) }}</p>
              <ul class="grid gap-1 text-sm">
                <li v-for="stop in restockStops" :key="stop.position" class="flex justify-between gap-3">
                  <span class="truncate">{{ stop.name }}</span>
                  <span class="hud-readout shrink-0 text-amber">{{ $tn(stop.restockAmount ?? 0) }} t</span>
                </li>
              </ul>
              <p class="text-xs text-muted-foreground">{{ $t("restock-hint") }}</p>
            </div>
          </HudPanel>

          <!-- Owner: the plan -->
          <HudPanel v-if="timetable.canEdit && timetable.status === 'active'" :title="$ts('plan')" :icon="LucideCalendarClock">
            <form class="grid gap-4" novalidate @submit.prevent="savePlan">
              <div class="grid gap-1.5">
                <Label for="timetable-name">{{ $t("name") }}</Label>
                <Input id="timetable-name" v-model="planName" :maxlength="MAX_TIMETABLE_NAME" required />
              </div>
              <div class="grid gap-1.5">
                <Label for="timetable-departure">{{ $t("departure") }}</Label>
                <Input id="timetable-departure" v-model="planDeparture" type="datetime-local" :disabled="timetable.departureLocked" />
                <p class="text-xs text-muted-foreground">{{ $t(timetable.departureLocked ? "departure-locked" : "departure-hint") }}</p>
              </div>
              <p class="text-xs text-muted-foreground">{{ $t("layover-hint") }}</p>
              <Button type="submit" variant="primary" class="w-fit" :disabled="busy || !planChanged || !planName.trim()">{{ $t("common.save") }}</Button>
            </form>
          </HudPanel>
        </div>
      </div>
    </div>
  </PageContent>

  <TimetableLayoverDialog v-model:open="layoverOpen" :timetable="timetable" :stop="layoverStop" @saved="show" />
  <TimetableImportDialog v-model:open="importOpen" :carrier-id="timetable?.carrier.id" :countdown="timetable?.countdown" @imported="opened" />
  <AdminConfirmDialog v-model="confirmRequest" />
</template>

<script lang="ts" setup>
import { LucideCalendarClock, LucideFuel, LucideRoute, LucideTrainTrack } from "@lucide/vue";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";

const { $api, $localeRoute } = useNuxtApp();
const { $ts, $tc } = useI18n();
const route = useRoute();
const timetableApi = timetableRepository($api);
const { isLoggedIn, ready } = useAuth();
const { message } = useApiError();
const { dayClockTime } = useTimeFormat();
const { carrierStatus } = useTimetableText();

const timetableId = computed(() => String(route.params.id));
const busy = ref(false);
const expanded = ref(false);
const layoverOpen = ref(false);
const layoverStop = ref<TimetableStop | null>(null);
const importOpen = ref(false);
const confirmRequest = ref<ConfirmRequest | null>(null);
const planName = ref("");
const planDeparture = ref("");
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Signed in, the owner and admins also get the restock notes and the controls. */
async function load(id: string) {
  await ready();
  return timetableApi.get(id, isLoggedIn.value);
}

const {
  data: timetable,
  error,
  refresh,
} = useAsyncData(
  () => `timetable-${timetableId.value}`,
  () => load(timetableId.value),
  { lazy: true, default: () => null }
);

watch(isLoggedIn, () => refresh());

// Forecasts move with the clock while no jump is plotted: load once a minute too.
const live = useLiveStream(
  computed(() => (timetable.value || !error.value ? `public/timetables/${timetableId.value}/live` : null)),
  () => refresh(),
  { every: 60_000 }
);

const notFound = computed(() => getHttpStatus(error.value) === 404);
const pageTitle = computed(() => timetable.value?.name ?? (notFound.value ? $ts("not-found-title") : "…"));
const carrierLabel = computed(() => timetable.value?.carrier.name ?? $ts("label"));
useHead({ title: () => `${timetable.value?.name ?? $ts("label")} | Ruehrstaat Squadron` });

const end = computed(() => timetable.value?.stops[timetable.value.stops.length - 1]);
const restockStops = computed(() => timetable.value?.stops.filter((stop) => stop.mustRestock) ?? []);
const jumpsMade = computed(() => Math.min(timetable.value?.position.stop ?? 0, timetable.value?.jumps ?? 0));
const distanceMade = computed(() => (timetable.value ? timetable.value.progress * timetable.value.distance : 0));
const status = computed(() => (timetable.value ? carrierStatus(timetable.value) : null));

/** The arrival at the end: what happened, else the forecast, else the plan. */
const arrivalUnknown = computed(() => !!end.value?.unknown && !end.value.actual.arrival);
const arrivalValue = computed(() => {
  const stop = end.value;
  if (!stop) return "–";
  const at = arrivalUnknown.value ? stop.planned.arrival : (shownArrival(stop) ?? stop.planned.arrival);
  if (at) return dayClockTime(at);
  if (arrivalUnknown.value) return $ts("timetable.time.unknown");
  return stop.planned.arrivalOffset !== undefined ? `+${formatDuration(stop.planned.arrivalOffset)}` : $ts("timetable.time.open");
});
const arrivalTone = computed(() => {
  if (arrivalUnknown.value) return "default";
  const band = end.value?.arrivalBand;
  return band === "very-late" ? "destructive" : band === "late" ? "warning" : band === "ok" ? "success" : "default";
});
const arrivalHint = computed(() => {
  const stop = end.value;
  if (!stop) return undefined;
  if (arrivalUnknown.value) return stop.planned.arrival ? $ts("arrival-unknown") : undefined;
  const delay = formatDelay(stop.arrivalDelay);
  if (stop.planned.arrival && delay) return $ts("arrival-planned", { time: dayClockTime(stop.planned.arrival), delay });
  if (stop.planned.arrival) return $ts("arrival-on-time");
  return undefined;
});

const countdownHint = computed(() => {
  const countdown = timetable.value?.countdown;
  if (!countdown) return "";
  return countdown.samples ? $tc("timetable.countdown.from-jumps", countdown.samples) : $ts("timetable.countdown.usual");
});

watch(
  () => [timetable.value?.name, timetable.value?.departAt] as const,
  ([name, departAt]) => {
    planName.value = name ?? "";
    planDeparture.value = toLocalInput(departAt ?? null);
  },
  { immediate: true }
);
const planChanged = computed(
  () => !!timetable.value && (planName.value.trim() !== timetable.value.name || fromLocalInput(planDeparture.value) !== (timetable.value.departAt && new Date(timetable.value.departAt).toISOString()))
);

function show(saved: Timetable) {
  timetable.value = saved;
}

function editStop(stop: TimetableStop) {
  layoverStop.value = stop;
  layoverOpen.value = true;
}

async function change(action: () => Promise<Timetable>) {
  busy.value = true;
  try {
    timetable.value = await action();
  } catch (err) {
    toast.error(message(err));
  } finally {
    busy.value = false;
  }
}

function savePlan() {
  const current = timetable.value;
  if (!current) return;
  const body: UpdateTimetableBody = {};
  if (planName.value.trim() !== current.name) body.name = planName.value.trim();
  if (!current.departureLocked) body.departAt = fromLocalInput(planDeparture.value);
  void change(() => timetableApi.update(current.id, body));
}

function setStatus(status: "active" | "archived") {
  void change(() => timetableApi.update(timetableId.value, { status }));
}

function confirmDelete() {
  confirmRequest.value = {
    title: $ts("delete-title"),
    description: $ts("delete-description"),
    confirmLabel: $ts("delete"),
    destructive: true,
    action: async () => {
      await timetableApi.remove(timetableId.value);
      await navigateTo($localeRoute({ name: "timetable" }));
      return true;
    },
  };
}

function opened(saved: Timetable) {
  if (saved.id === timetableId.value) timetable.value = saved;
  else navigateTo($localeRoute({ name: "timetable-id", params: { id: saved.id } }));
}
</script>
