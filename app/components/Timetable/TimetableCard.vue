<template>
  <HudPanel v-if="row || canImport" :title="$ts('timetable.card.title')" :icon="LucideTrainTrack">
    <template #actions>
      <i18n-link v-if="row" :to="{ name: 'timetable-id', params: { id: row.id } }" class="flex items-center gap-1 text-xs font-medium text-highlight hover:underline">
        {{ $t("timetable.card.open") }}
        <LucideArrowRight class="size-3.5" aria-hidden="true" />
      </i18n-link>
    </template>

    <div v-if="row" class="grid gap-3">
      <div class="grid gap-0.5">
        <p class="flex flex-wrap items-center gap-x-2 font-headline text-lg font-semibold">
          {{ row.from }}
          <LucideArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
          <span class="sr-only">{{ $t("timetable.card.to") }}</span>
          {{ row.to }}
        </p>
        <p v-if="row.name !== `${row.from} → ${row.to}`" class="truncate text-xs text-muted-foreground">{{ row.name }}</p>
      </div>
      <TimetableProgress :progress="row.progress" :band="row.state === 'done' ? row.arrival.band : row.departure.band" :label="$ts('timetable.progress', { from: row.from, to: row.to })" />
      <p class="flex items-center gap-1.5 text-sm" :class="status?.tone">
        <span v-if="status?.pulse" class="size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
        {{ status?.text }}
      </p>
      <dl class="grid grid-cols-2 gap-4">
        <div v-if="row.state !== 'done' && row.state !== 'ended'">
          <dt class="hud-label text-muted-foreground">{{ $t("timetable.time.departure") }}</dt>
          <dd class="mt-1">
            <TimetableTime :planned="row.departure.planned" :shown="row.departure.forecast" :delay="row.departure.delay" :band="row.departure.band" :unknown="row.state === 'unknown'" :day="today" />
          </dd>
        </div>
        <div>
          <dt class="hud-label text-muted-foreground">{{ $t("timetable.time.arrival") }}</dt>
          <dd class="mt-1">
            <TimetableTime :planned="row.arrival.planned" :shown="row.arrival.forecast" :delay="row.arrival.delay" :band="row.arrival.band" :day="today" />
          </dd>
        </div>
      </dl>
      <p v-if="row.notice" class="flex items-start gap-1.5 text-xs font-medium text-warning">
        <component :is="NOTICE_ICONS[row.notice.code] ?? NOTICE_FALLBACK_ICON" class="mt-px size-3.5 shrink-0" aria-hidden="true" />
        {{ noticeText(row.notice, $ts) }}
      </p>
    </div>

    <!-- The owner without a timetable -->
    <div v-else class="grid gap-3">
      <p class="text-sm text-muted-foreground">{{ $t("timetable.card.none") }}</p>
      <Button variant="secondary" size="sm" class="w-fit" @click="importOpen = true">
        <LucideFileUp />
        {{ $t("timetable.import.open") }}
      </Button>
    </div>
  </HudPanel>

  <TimetableImportDialog v-if="canImport" v-model:open="importOpen" :carrier-id="carrierId" :countdown="board?.countdown" @imported="opened" />
</template>

<script lang="ts" setup>
import { LucideTrainTrack } from "@lucide/vue";

// The carrier's timetable on its page: where it is headed, how far along and how late. Its
// owner can import one from here.
const props = defineProps<{ carrierId: string; canImport: boolean }>();

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const { now } = useTimeFormat();
const { boardStatus } = useTimetableText();
const timetableApi = timetableRepository($api);
const importOpen = ref(false);
const today = computed(() => new Date(now.value).toISOString());

const { data: board, refresh } = useAsyncData(
  () => `timetable-carrier-${props.carrierId}`,
  () => timetableApi.board({ carrier: props.carrierId }),
  { lazy: true, default: () => null }
);

/** Its active timetable, else the one it finished today. */
const row = computed(() => {
  const rows = board.value?.timetables ?? [];
  return rows.find((timetable) => timetable.status === "active") ?? rows.find((timetable) => timetable.status === "done") ?? null;
});
const status = computed(() => (row.value ? boardStatus(row.value) : null));

useLiveStream(
  computed(() => (row.value ? `public/timetables/${row.value.id}/live` : null)),
  () => refresh(),
  { every: 60_000 }
);

function opened(timetable: Timetable) {
  navigateTo($localeRoute({ name: "timetable-id", params: { id: timetable.id } }));
}
</script>
