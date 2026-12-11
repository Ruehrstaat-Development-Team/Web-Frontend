<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <HudStat
        :label="$ts('countdown-now')"
        :value="board ? `≈ ${formatDuration(board.countdown.now)}` : null"
        :hint="board ? countdownHint(board.countdown) : undefined"
        size="lg"
        :tone="board?.countdown.high ? 'warning' : 'highlight'"
        align="end"
      />
    </template>
    <template v-if="importable.length" #buttons>
      <Button variant="primary" @click="importOpen = true">
        <LucidePlus />
        {{ $t("timetable.import.open") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <Select v-model="scope">
          <SelectTrigger class="w-56" :aria-label="$ts('filter')">
            <LucideFilter class="text-muted-foreground" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="current">{{ $t("scope.current") }}</SelectItem>
            <SelectItem value="all">{{ $t("scope.all") }}</SelectItem>
          </SelectContent>
        </Select>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <!-- What the colours mean -->
          <ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" :aria-label="$ts('timetable.legend.label')">
            <li class="flex items-center gap-1.5"><span class="size-2 bg-success" aria-hidden="true" />{{ $t("timetable.legend.ok") }}</li>
            <li class="flex items-center gap-1.5"><span class="size-2 bg-amber" aria-hidden="true" />{{ $t("timetable.legend.late") }}</li>
            <li class="flex items-center gap-1.5"><span class="size-2 bg-destructive" aria-hidden="true" />{{ $t("timetable.legend.very-late") }}</li>
          </ul>
          <TimetableLive :state="live.state.value" />
        </div>
      </div>

      <HudAlert v-if="error && !board" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <div v-else-if="!board" class="grid gap-px" aria-hidden="true">
        <Skeleton v-for="n in 4" :key="n" class="h-32 rounded-none" />
      </div>

      <div v-else-if="!board.timetables.length" class="grid place-items-center gap-4 border border-dashed border-border px-6 py-16 text-center">
        <LucideTrainTrack class="size-10 text-muted-foreground" aria-hidden="true" />
        <p class="max-w-md text-muted-foreground">{{ $t(scope === "current" ? "empty-current" : "empty") }}</p>
      </div>

      <!-- The departures board -->
      <ul v-else class="grid gap-px border border-border bg-border">
        <li v-for="row in board.timetables" :key="row.id">
          <i18n-link
            :to="{ name: 'timetable-id', params: { id: row.id } }"
            class="group grid gap-x-5 gap-y-3 bg-card p-4 transition-colors hover:bg-muted/60 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:p-5"
          >
            <!-- The next departure, or the arrival once there -->
            <div class="flex flex-wrap items-baseline gap-x-2 sm:grid sm:content-start sm:gap-0.5">
              <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t(leadsWithArrival(row) ? "timetable.time.arrival" : "timetable.time.departure") }}</span>
              <TimetableTime v-bind="leadTime(row)" size="lg" />
            </div>

            <div class="grid min-w-0 gap-1">
              <p class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <LucideRocket class="size-3.5 shrink-0 text-highlight" aria-hidden="true" />
                <span class="truncate">{{ row.carrier.name }}</span>
                <span class="hud-readout shrink-0">{{ row.carrier.callsign }}</span>
              </p>
              <h2 class="flex flex-wrap items-center gap-x-2 font-headline text-lg leading-snug font-semibold group-hover:text-highlight">
                <span>{{ row.from }}</span>
                <LucideArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
                <span class="sr-only">{{ $t("to") }}</span>
                <span>{{ row.to }}</span>
              </h2>
              <p v-if="row.name !== `${row.from} → ${row.to}`" class="truncate text-xs text-muted-foreground">{{ row.name }}</p>
              <p class="flex items-center gap-1.5 text-sm" :class="boardStatus(row).tone">
                <span v-if="boardStatus(row).pulse" class="size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
                {{ boardStatus(row).text }}
              </p>
              <p v-if="row.nextLayover && row.state !== 'layover' && row.state !== 'done' && row.state !== 'ended'" class="flex items-center gap-1.5 text-xs text-muted-foreground">
                <LucideBed class="size-3.5 shrink-0" aria-hidden="true" />
                {{ layoverText(row.nextLayover) }}
              </p>
              <p v-if="row.notice" class="flex items-start gap-1.5 text-xs font-medium text-warning">
                <component :is="NOTICE_ICONS[row.notice.code] ?? NOTICE_FALLBACK_ICON" class="mt-px size-3.5 shrink-0" aria-hidden="true" />
                {{ noticeText(row.notice, $ts) }}
              </p>
              <TimetableProgress
                class="mt-2"
                :progress="row.progress"
                :band="row.state === 'done' ? row.arrival.band : row.departure.band"
                :label="$ts('timetable.progress', { from: row.from, to: row.to })"
              />
            </div>

            <!-- When it gets there -->
            <div v-if="!leadsWithArrival(row)" class="flex flex-wrap items-baseline gap-x-2 sm:grid sm:content-start sm:justify-items-end sm:gap-0.5">
              <span class="hud-label text-[0.625rem] text-muted-foreground">{{ $t("timetable.time.arrival") }}</span>
              <TimetableTime :planned="row.arrival.planned" :shown="row.arrival.forecast" :delay="row.arrival.delay" :band="row.arrival.band" :day="today" />
            </div>
          </i18n-link>
        </li>
      </ul>
      <p class="text-xs text-muted-foreground">{{ $t("timetable.time-zone", { zone }) }}</p>
    </div>
  </PageContent>

  <TimetableImportDialog v-model:open="importOpen" :countdown="board?.countdown" @imported="opened" />
</template>

<script lang="ts" setup>
const { $api, $localeRoute } = useNuxtApp();
const { $ts, $tc } = useI18n();
const { isLoggedIn } = useAuth();
const { message } = useApiError();
const { dayClockTime, now } = useTimeFormat();
const { boardStatus } = useTimetableText();
const timetableApi = timetableRepository($api);

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const scope = ref<"current" | "all">("current");
const importOpen = ref(false);
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times on another day than today carry their weekday. */
const today = computed(() => new Date(now.value).toISOString());

const {
  data: board,
  error,
  refresh,
} = useAsyncData(
  () => `timetable-board-${scope.value}`,
  () => timetableApi.board({ all: scope.value === "all" }),
  { lazy: true, default: () => null }
);

// Forecasts move with the clock while no jump is plotted: load once a minute too.
const live = useLiveStream(
  computed(() => "public/timetables/live"),
  () => refresh(),
  { every: 60_000 }
);

/** The carriers the user may import a route for. */
const { data: importable } = useAsyncData(
  () => `timetable-importable-${isLoggedIn.value}`,
  async () => (isLoggedIn.value ? await timetableApi.importableCarriers().catch(() => []) : []),
  { lazy: true, default: () => [] as TimetableCarrierChoice[] }
);

function leadsWithArrival(row: TimetableSummary) {
  return row.state === "done" || row.state === "ended";
}

function leadTime(row: TimetableSummary) {
  const pair = leadsWithArrival(row) ? row.arrival : row.departure;
  return { planned: pair.planned, shown: pair.forecast, delay: pair.delay, band: pair.band, unknown: row.state === "unknown", day: today.value };
}

function layoverText(layover: NonNullable<TimetableSummary["nextLayover"]>) {
  const departs = layover.departure.forecast ?? layover.departure.planned;
  if (layover.noStay) return $ts("timetable.board.next-layover-dropped", { system: layover.name });
  return departs ? $ts("timetable.board.next-layover", { system: layover.name, time: dayClockTime(departs) }) : $ts("timetable.board.next-layover-open", { system: layover.name });
}

function countdownHint(countdown: JumpCountdown) {
  return countdown.samples ? $tc("timetable.countdown.from-jumps", countdown.samples) : $ts("timetable.countdown.usual");
}

function opened(timetable: Timetable) {
  navigateTo($localeRoute({ name: "timetable-id", params: { id: timetable.id } }));
}
</script>
