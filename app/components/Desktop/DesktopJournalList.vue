<template>
  <HudPanel :title="$ts('desktop.journal.title')" :icon="LucideScrollText" content-class="px-0! pb-0!">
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
      <li v-for="entry in visible" :key="entry.seq" class="journal-row">
        <button
          type="button"
          class="grid w-full cursor-pointer grid-cols-[5.5rem_minmax(0,11rem)_6.5rem_minmax(0,1fr)_auto] items-center gap-3 px-6 py-2 text-left text-sm transition-colors hover:bg-accent/40 focus-visible:bg-accent/40 focus-visible:outline-none"
          :aria-expanded="open === entry.seq"
          @click="open = open === entry.seq ? null : entry.seq"
        >
          <time class="hud-readout text-xs text-muted-foreground" :datetime="entry.timestamp" :title="fullTime(entry.timestamp)">{{ shortTime(entry.timestamp) }}</time>
          <span class="truncate font-medium" :title="entry.event">{{ entry.event || "?" }}</span>
          <Badge :variant="badge[entry.status]" class="justify-self-start">
            <LucideLoaderCircle v-if="entry.status === 'queued'" class="animate-spin" aria-hidden="true" />
            {{ $t(`desktop.journal.status.${entry.status}`) }}
          </Badge>
          <span class="min-w-0 truncate text-muted-foreground">
            <span v-if="entry.action" class="text-foreground">{{ describe(entry.action) }}</span>
            <span v-if="entry.action && entry.reason"> · </span>
            <span v-if="entry.reason">{{ term("reasons", entry.reason) }}</span>
          </span>
          <LucideChevronDown class="size-4 text-muted-foreground transition-transform" :class="open === entry.seq && 'rotate-180'" aria-hidden="true" />
        </button>
        <div v-if="open === entry.seq" class="grid gap-3 bg-muted/40 px-6 py-4 text-xs">
          <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
            <template v-if="entry.carrierId">
              <dt class="text-muted-foreground">{{ $t("desktop.journal.carrier") }}</dt>
              <dd class="hud-readout">{{ entry.carrierId }}</dd>
            </template>
            <template v-if="entry.attempts">
              <dt class="text-muted-foreground">{{ $t("desktop.journal.attempts") }}</dt>
              <dd class="hud-readout">{{ entry.attempts }}</dd>
            </template>
            <template v-if="entry.detail">
              <dt class="text-muted-foreground">{{ $t("desktop.journal.detail") }}</dt>
              <dd class="break-words">{{ entry.detail }}</dd>
            </template>
            <dt class="text-muted-foreground">{{ $t("desktop.journal.file") }}</dt>
            <dd class="hud-readout truncate">{{ entry.file }}</dd>
          </dl>
          <!-- The line as the game wrote it. Text only: it is data from the journal, never markup. -->
          <pre class="hud-readout max-h-80 overflow-auto border border-border bg-background p-3 text-[0.6875rem] leading-relaxed whitespace-pre-wrap break-all">{{ pretty(entry.raw) }}</pre>
        </div>
      </li>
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

const { $ts, $has, $getLocale } = useI18n();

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

const badge: Record<DesktopEntryStatus, BadgeVariants["variant"]> = {
  sent: "success",
  queued: "default",
  rejected: "destructive",
  failed: "destructive",
  skipped: "warning",
  history: "outline",
  ignored: "secondary",
};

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
    default:
      return action.kind;
  }
}

const timeFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
const dateTimeFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium", timeStyle: "medium" }));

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
