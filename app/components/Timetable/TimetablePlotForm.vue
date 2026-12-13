<template>
  <fieldset :disabled="busy" class="grid min-w-0 gap-4">
    <div class="grid gap-1.5">
      <Label :for="`${id}-0`">{{ $t("timetable.plot.start") }}</Label>
      <TimetableSystemInput :id="`${id}-0`" v-model="stops[0]!.name" :placeholder="$ts('timetable.plot.system')" :aria-invalid="stops[0]!.unknown || undefined" />
    </div>

    <div class="grid gap-1.5">
      <Label :for="`${id}-1`">{{ $t("timetable.plot.destinations") }}</Label>
      <ol class="grid gap-2">
        <li v-for="(stop, index) in stops.slice(1)" :key="stop.key" class="flex items-center gap-1">
          <TimetableSystemInput
            :id="`${id}-${index + 1}`"
            v-model="stop.name"
            class="flex-1"
            :placeholder="$ts('timetable.plot.system')"
            :aria-label="$ts('timetable.plot.destination', { number: index + 1 })"
            :aria-invalid="stop.unknown || undefined"
          />
          <template v-if="stops.length > 2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="size-8 shrink-0"
              :disabled="index === 0"
              :aria-label="$ts('timetable.plot.move-up', { number: index + 1 })"
              @click="swap(index + 1, index)"
            >
              <LucideArrowUp />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="size-8 shrink-0"
              :disabled="index === stops.length - 2"
              :aria-label="$ts('timetable.plot.move-down', { number: index + 1 })"
              @click="swap(index + 1, index + 2)"
            >
              <LucideArrowDown />
            </Button>
            <Button type="button" variant="ghost" size="icon" class="size-8 shrink-0" :aria-label="$ts('timetable.plot.remove', { number: index + 1 })" @click="stops.splice(index + 1, 1)">
              <LucideX />
            </Button>
          </template>
        </li>
      </ol>
      <Button v-if="stops.length < MAX_PLOT_SYSTEMS" type="button" variant="secondary" size="sm" class="mt-1 w-fit" @click="add">
        <LucidePlus />
        {{ $t("timetable.plot.add") }}
      </Button>
    </div>

    <div class="grid gap-1.5">
      <Label :for="`${id}-used`">{{ $t("timetable.plot.used") }}</Label>
      <Input :id="`${id}-used`" v-model="used" type="number" inputmode="numeric" min="0" :max="CARRIER_CARGO_CAPACITY" step="1" class="sm:max-w-48" :aria-invalid="capacity === null || undefined" />
      <p class="text-xs text-muted-foreground">{{ $t(usedKnown ? "timetable.plot.used-hint" : "timetable.plot.used-unknown") }}</p>
    </div>

    <p v-if="busy" class="flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <LucideLoaderCircle class="size-4 animate-spin" aria-hidden="true" />
      {{ $t("timetable.plot.plotting") }}
    </p>
    <p v-else-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
    <HudAlert v-else-if="slowJob" variant="warning" :title="$ts('timetable.plot.slow-title')">
      {{ $t("timetable.plot.slow") }}
      <a :href="spanshLink(slowJob)" target="_blank" rel="noopener noreferrer" class="font-medium text-highlight hover:underline">{{ $t("timetable.plot.on-spansh") }}</a>
    </HudAlert>
  </fieldset>
</template>

<script lang="ts" setup>
// Has spansh plot a route through the systems entered here. The model is the plotted route; any
// change to what was entered discards it.
type Stop = { key: number; name: string; unknown: boolean };

const props = defineProps<{ carrier?: TimetableCarrierChoice }>();
const plotted = defineModel<RoutePlot | null>({ required: true });
const busy = defineModel<boolean>("busy", { required: true });

/** As the API caps them, the start included. */
const MAX_PLOT_SYSTEMS = 20;
/** Spansh takes seconds for most routes; after this we stop asking. */
const PATIENCE = 2 * 60 * 1000;

const { $api } = useNuxtApp();
const { message } = useApiError();
const timetableApi = timetableRepository($api);
const id = useId();

let nextKey = 0;
const blank = (): Stop => ({ key: nextKey++, name: "", unknown: false });
const stops = ref<Stop[]>([blank(), blank()]);
const used = ref<string | number>("");
const error = ref("");
const slowJob = ref("");
/** Counts plots; an answer to an older one is dropped. */
let run = 0;

const usedKnown = computed(() => typeof props.carrier?.usedCapacity === "number");
const capacity = computed(() => {
  const value = Number(used.value);
  return used.value !== "" && Number.isInteger(value) && value >= 0 && value <= CARRIER_CARGO_CAPACITY ? value : null;
});
/** The start and the destinations that were filled in. */
const systems = computed(() => stops.value.map((stop) => stop.name.trim()).filter((name, index) => name || index === 0));
const ready = computed(() => !!props.carrier && !!systems.value[0] && systems.value.length > 1 && capacity.value !== null);

// What the carrier fills in, as long as it wasn't changed by hand: where it is, and its load.
let filled = { start: "", used: "" as string | number };
watch(
  () => props.carrier?.id,
  async () => {
    const carrier = props.carrier;
    if (!carrier) return;
    if (used.value === filled.used) used.value = filled.used = Math.min(carrier.usedCapacity ?? CARRIER_CARGO_CAPACITY, CARRIER_CARGO_CAPACITY);
    const start = () => stops.value[0]!;
    if (start().name !== filled.start) return;
    start().name = filled.start = "";
    try {
      const [system] = await timetableApi.systemAt(carrier.currentLocation);
      if (system && props.carrier?.id === carrier.id && !start().name) start().name = filled.start = system;
    } catch {
      // Then it is typed in.
    }
  },
  { immediate: true }
);

watch([() => systems.value.join("\n"), capacity], () => {
  run++;
  plotted.value = null;
  error.value = "";
  slowJob.value = "";
  for (const stop of stops.value) stop.unknown = false;
});

onBeforeUnmount(() => {
  run++;
  busy.value = false;
});

function add() {
  stops.value.push(blank());
  void nextTick(() => document.getElementById(`${id}-${stops.value.length - 1}`)?.focus());
}

function swap(a: number, b: number) {
  const list = stops.value;
  [list[a], list[b]] = [list[b]!, list[a]!];
}

async function plot() {
  if (!ready.value || busy.value) return;
  const mine = ++run;
  busy.value = true;
  error.value = "";
  slowJob.value = "";
  try {
    const { job } = await timetableApi.plotRoute({ carrierId: props.carrier!.id, systems: systems.value, capacityUsed: capacity.value! });
    const route = await finished(job, mine);
    if (mine !== run) return;
    plotted.value = route;
    if (!route) slowJob.value = job;
  } catch (failure) {
    if (mine !== run) return;
    error.value = message(failure);
    void markUnknown(getApiError(failure)?.code, mine);
  } finally {
    if (mine === run) busy.value = false;
  }
}

/** Asks for the job until spansh is done with it; null when that takes too long. */
async function finished(job: string, mine: number): Promise<RoutePlot | null> {
  const until = Date.now() + PATIENCE;
  for (let wait = 1000; Date.now() < until && mine === run; wait = Math.min(wait + 1000, 5000)) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    if (mine !== run) break;
    try {
      const route = await timetableApi.getPlot(job);
      if (route.ready) return route;
    } catch (failure) {
      // Spansh or the network may be gone for a moment; anything else is final.
      const code = getApiError(failure)?.code;
      if (code && code !== ApiErrorCode.SpanshUnavailable) throw failure;
    }
  }
  return null;
}

/** Spansh only says that it doesn't know a destination: look up which one it is. */
async function markUnknown(code: string | undefined, mine: number) {
  if (code === ApiErrorCode.UnknownStartSystem) stops.value[0]!.unknown = true;
  if (code !== ApiErrorCode.UnknownDestinationSystem) return;
  const destinations = stops.value.slice(1).filter((stop) => stop.name.trim());
  await Promise.all(
    destinations.map(async (stop) => {
      const name = stop.name.trim().toLowerCase();
      try {
        const known = destinations.length > 1 && (await timetableApi.searchSystems(name)).some((system) => system.toLowerCase() === name);
        if (mine === run) stop.unknown = !known;
      } catch {
        // The message above says enough.
      }
    })
  );
}

defineExpose({ ready, plot });
</script>
