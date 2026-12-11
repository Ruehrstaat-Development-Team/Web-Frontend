<template>
  <div class="grid gap-3">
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
    <p class="flex items-center gap-1.5 text-sm" :class="status.tone">
      <span v-if="status.pulse" class="size-1.5 shrink-0 bg-current motion-safe:animate-pulse" aria-hidden="true" />
      {{ status.text }}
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
</template>

<script lang="ts" setup>
// A timetable at a glance, as a board row gives it: from where to where, how far along, what
// the carrier does now, and its next departure and the arrival, with how late they are.
const props = defineProps<{ row: TimetableSummary }>();

const { $ts } = useI18n();
const { now } = useTimeFormat();
const { boardStatus } = useTimetableText();
const today = computed(() => new Date(now.value).toISOString());
const status = computed(() => boardStatus(props.row));
</script>
