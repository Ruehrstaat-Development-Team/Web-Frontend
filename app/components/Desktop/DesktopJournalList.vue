<template>
  <HudPanel :title="$ts('desktop.journal.title')" :icon="LucideScrollText" class="@container/events" content-class="px-0! pb-0!">
    <template #actions>
      <div class="flex flex-wrap gap-1" role="radiogroup" :aria-label="$ts('desktop.journal.filter')">
        <button
          v-for="option in filters"
          :key="option"
          type="button"
          role="radio"
          :aria-checked="filter === option"
          :class="cn(buttonVariants({ variant: filter === option ? 'secondary' : 'ghost', size: 'sm' }))"
          @click="filter = option"
        >
          {{ $t(`desktop.journal.filters.${option}`) }}
          <span class="hud-readout text-[0.6875rem] text-muted-foreground">{{ counts[option] }}</span>
        </button>
      </div>
    </template>

    <p v-if="visible.length === 0" class="px-6 pb-6 text-sm text-muted-foreground">
      {{ $t(entries.length === 0 ? "desktop.journal.empty" : "desktop.journal.empty-filter") }}
    </p>

    <ol v-else class="divide-y divide-border border-t border-border" :aria-label="$ts('desktop.journal.title')">
      <template v-for="row in rows" :key="row.key">
        <li v-if="row.kind === 'day'" role="presentation">
          <h3 class="bg-muted/30 px-6 py-1.5 text-xs font-medium text-muted-foreground">{{ row.label }}</h3>
        </li>
        <li v-else class="journal-row">
          <!-- Narrow panel: what the line did goes to a second line instead of shrinking to nothing. -->
          <button
            type="button"
            class="grid w-full cursor-pointer grid-cols-[5.5rem_minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-0.5 px-6 py-2 text-left text-sm transition-colors hover:bg-accent/40 focus-visible:bg-accent/40 focus-visible:outline-none @2xl/events:grid-cols-[5.5rem_minmax(0,11rem)_6.5rem_minmax(0,1fr)_auto]"
            :aria-expanded="open === row.entry.seq"
            @click="open = open === row.entry.seq ? null : row.entry.seq"
          >
            <time class="hud-readout text-xs text-muted-foreground" :datetime="row.entry.timestamp" :title="fullTime(row.entry.timestamp)">{{ shortTime(row.entry.timestamp) }}</time>
            <span class="truncate font-medium" :title="row.entry.event">{{ row.entry.event || "?" }}</span>
            <Badge :variant="badge[row.entry.status]" class="justify-self-start" :title="row.entry.status === 'history' ? term('reasons', row.entry.reason) : undefined">
              <LucideLoaderCircle v-if="row.entry.status === 'queued'" class="animate-spin" aria-hidden="true" />
              {{ $t(`desktop.journal.status.${row.entry.status}`) }}
            </Badge>
            <span v-if="row.entry.action || shownReason(row.entry)" class="col-start-2 col-end-4 row-start-2 min-w-0 truncate text-muted-foreground @2xl/events:col-auto @2xl/events:row-auto">
              <span v-if="row.entry.action" class="text-foreground">{{ describe(row.entry.action) }}</span>
              <span v-if="row.entry.action && shownReason(row.entry)"> · </span>
              <span v-if="shownReason(row.entry)">{{ term("reasons", shownReason(row.entry)) }}</span>
            </span>
            <LucideChevronDown
              class="col-start-4 row-start-1 size-4 text-muted-foreground transition-transform @2xl/events:col-start-5"
              :class="open === row.entry.seq && 'rotate-180'"
              aria-hidden="true"
            />
          </button>
          <div v-if="open === row.entry.seq" class="grid gap-3 bg-muted/40 px-6 py-4 text-xs">
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
              <template v-if="row.entry.carrierId">
                <dt class="text-muted-foreground">{{ $t("desktop.journal.carrier") }}</dt>
                <dd class="hud-readout">{{ row.entry.carrierId }}</dd>
              </template>
              <template v-if="row.entry.attempts">
                <dt class="text-muted-foreground">{{ $t("desktop.journal.attempts") }}</dt>
                <dd class="hud-readout">{{ row.entry.attempts }}</dd>
              </template>
              <template v-if="row.entry.detail">
                <dt class="text-muted-foreground">{{ $t("desktop.journal.detail") }}</dt>
                <dd class="break-words">{{ row.entry.detail }}</dd>
              </template>
              <dt class="text-muted-foreground">{{ $t("desktop.journal.file") }}</dt>
              <dd class="hud-readout truncate">{{ row.entry.file }}</dd>
            </dl>
            <!-- The line as the game wrote it. Text only: it is data from the journal, never markup. -->
            <pre class="hud-readout max-h-80 overflow-auto border border-border bg-background p-3 text-[0.6875rem] leading-relaxed whitespace-pre-wrap break-all">{{ pretty(row.entry.raw) }}</pre>
          </div>
        </li>
      </template>
    </ol>
  </HudPanel>
</template>

<script lang="ts" setup>
import type { DeepReadonly } from "vue";
import { LucideScrollText } from "@lucide/vue";
import { buttonVariants } from "@/components/ui/button";
import type { BadgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const props = defineProps<{ entries: DeepReadonly<DesktopLogEntry[]> }>();

const { $ts, $tn, $has, $getLocale } = useI18n();

type Filter = "carrier" | "problems" | "all";
const filters: Filter[] = ["carrier", "problems", "all"];
const filter = ref<Filter>("carrier");
const open = ref<number | null>(null);

type Entry = DeepReadonly<DesktopLogEntry>;
const matches: Record<Filter, (entry: Entry) => boolean> = {
  carrier: (entry) => !!entry.action,
  problems: (entry) => entry.status === "rejected" || entry.status === "failed" || entry.status === "skipped",
  all: () => true,
};

const counts = computed(() => ({
  carrier: props.entries.filter(matches.carrier).length,
  problems: props.entries.filter(matches.problems).length,
  all: props.entries.length,
}));

// Newest first.
const visible = computed(() => props.entries.filter(matches[filter.value]).reverse());

type Row = { kind: "day"; key: string; label: string } | { kind: "entry"; key: number; entry: Entry };

/** The visible lines, with a heading before each day when they span more than one. */
const rows = computed<Row[]>(() => {
  const days = visible.value.map((entry) => dayKey(entry.timestamp));
  const severalDays = new Set(days.filter(Boolean)).size > 1;
  const result: Row[] = [];
  let lastDay = "";
  visible.value.forEach((entry, index) => {
    const day = days[index]!;
    if (severalDays && day && day !== lastDay) {
      result.push({ kind: "day", key: `day-${day}-${index}`, label: dayLabel(entry.timestamp) });
      lastDay = day;
    }
    result.push({ kind: "entry", key: entry.seq, entry });
  });
  return result;
});

const badge: Record<DesktopEntryStatus, BadgeVariants["variant"]> = {
  sent: "success",
  queued: "default",
  rejected: "destructive",
  failed: "destructive",
  skipped: "warning",
  history: "outline",
  ignored: "secondary",
};

/** The reason worth a place in the row: "Earlier" says "from before the app started" already. */
function shownReason(entry: Entry) {
  return entry.status === "history" ? "" : (entry.reason ?? "");
}

/** A translated value from the journal, or the value itself when it is new to us. */
function term(group: string, value = "") {
  const key = `desktop.journal.${group}.${value.toLowerCase()}`;
  return value && $has(key) ? $ts(key) : value;
}

function describe(action: DeepReadonly<DesktopAction>): string {
  switch (action.kind) {
    case "jump":
      return $ts("desktop.journal.actions.jump", { target: action.target ?? "" });
    case "cancel":
      return $ts("desktop.journal.actions.cancel");
    case "access":
      return $ts("desktop.journal.actions.access", { target: term("access", action.target) });
    case "service":
      return $ts("desktop.journal.actions.service", { target: action.target ?? "", operation: term("operations", action.operation) });
    case "seen":
      return $ts("desktop.journal.actions.seen", { target: action.target ?? "" });
    case "market":
      return action.sells === undefined && action.buys === undefined
        ? $ts("desktop.journal.actions.market-opened")
        : $ts("desktop.journal.actions.market", { sells: action.sells ?? 0, buys: action.buys ?? 0 });
    case "trade":
      return $ts(action.operation === "sell" ? "desktop.journal.actions.sold" : "desktop.journal.actions.bought", { count: $tn(action.count ?? 0), target: action.target ?? "" });
    case "transfer":
      return $ts(`desktop.journal.actions.transfer-${action.operation ?? "mixed"}`, { count: $tn(action.count ?? 0), target: action.target ?? "" });
    case "stats":
      return action.fuel === undefined
        ? $ts("desktop.journal.actions.stats", { count: $tn(action.count ?? 0) })
        : $ts("desktop.journal.actions.stats-fuel", { count: $tn(action.count ?? 0), fuel: $tn(action.fuel) });
    case "finance":
      return $ts("desktop.journal.actions.finance", { credits: $tn(action.credits ?? 0) });
    case "bank":
      return $ts(action.operation === "withdraw" ? "desktop.journal.actions.withdrawn" : "desktop.journal.actions.deposited", { credits: $tn(action.credits ?? 0) });
    case "fuel":
      return $ts("desktop.journal.actions.fuel", { count: $tn(action.count ?? 0), fuel: $tn(action.fuel ?? 0) });
    case "cargo":
      return $ts("desktop.journal.actions.cargo", { count: $tn(action.count ?? 0) });
    case "goals":
      return $ts("desktop.journal.actions.goals", { target: action.target ?? "" });
    case "sale": {
      const values = { count: $tn(action.count ?? 0), target: action.target ?? "", credits: $tn(action.credits ?? 0) };
      return action.place ? $ts("desktop.journal.actions.sale", { ...values, place: action.place }) : $ts("desktop.journal.actions.sale-unnamed", values);
    }
    case "depot": {
      const progress = percentFormat.value.format(action.progress ?? 0);
      return action.target ? $ts("desktop.journal.actions.depot", { target: action.target, progress }) : $ts("desktop.journal.actions.depot-unnamed", { progress });
    }
    default:
      return action.kind;
  }
}

const percentFormat = computed(() => new Intl.NumberFormat($getLocale(), { style: "percent", maximumFractionDigits: 1 }));
const timeFormat = computed(() => new Intl.DateTimeFormat(dateLocale($getLocale()), { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
const dateTimeFormat = computed(() => new Intl.DateTimeFormat(dateLocale($getLocale()), { ...DATE_TIME_PARTS, second: "2-digit" }));

const dayFormat = computed(() => new Intl.DateTimeFormat(dateLocale($getLocale()), { weekday: "long", ...DATE_PARTS }));

/** The local calendar day of a timestamp, or "" when it can't be read. */
function dayKey(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dayLabel(timestamp: string) {
  if (dayKey(timestamp) === dayKey(new Date().toISOString())) return $ts("desktop.journal.today");
  return dayFormat.value.format(new Date(timestamp));
}

function shortTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "–" : timeFormat.value.format(date);
}

function fullTime(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : dateTimeFormat.value.format(date);
}

function pretty(raw: unknown) {
  return typeof raw === "string" ? raw : JSON.stringify(raw, null, 2);
}
</script>

<style scoped>
/* Up to a thousand rows: let the browser skip laying out the ones off screen. */
.journal-row {
  content-visibility: auto;
  contain-intrinsic-size: auto 2.5rem;
}
</style>
