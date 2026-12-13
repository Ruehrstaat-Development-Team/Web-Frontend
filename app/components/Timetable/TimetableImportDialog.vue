<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-h-[92dvh] max-w-xl overflow-y-auto">
      <DialogHeader>
        <HudSectionLabel>{{ $t("timetable.import.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("timetable.import.title") }}</DialogTitle>
        <DialogDescription>{{ $t("timetable.import.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="submit">
        <!-- Which carrier flies it -->
        <div class="grid gap-1.5">
          <Label :for="`${id}-carrier`">{{ $t("timetable.import.carrier") }}</Label>
          <Skeleton v-if="carriersLoading" class="h-10 rounded-none" />
          <p v-else-if="!carriers.length" class="border border-dashed border-border p-3 text-sm text-muted-foreground">{{ $t("timetable.import.no-carriers") }}</p>
          <Select v-else v-model="carrierId">
            <SelectTrigger :id="`${id}-carrier`" class="w-full"><SelectValue :placeholder="$ts('timetable.import.pick-carrier')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="carrier in carriers" :key="carrier.id" :value="carrier.id">{{ carrier.name }} · {{ carrier.callsign }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- The route: plotted here, spansh's export file, or its results link -->
        <Tabs v-model="source" :unmount-on-hide="false" class="min-w-0">
          <TabsList class="w-full">
            <TabsTrigger value="plot" class="min-w-0 flex-1 px-1 max-sm:text-xs sm:px-2"
              ><LucideRoute class="mr-2 inline size-4 align-text-bottom max-sm:hidden" />{{ $t("timetable.import.from-plot") }}</TabsTrigger
            >
            <TabsTrigger value="file" class="min-w-0 flex-1 px-1 max-sm:text-xs sm:px-2"
              ><LucideFileUp class="mr-2 inline size-4 align-text-bottom max-sm:hidden" />{{ $t("timetable.import.from-file") }}</TabsTrigger
            >
            <TabsTrigger value="link" class="min-w-0 flex-1 px-1 max-sm:text-xs sm:px-2"
              ><LucideLink class="mr-2 inline size-4 align-text-bottom max-sm:hidden" />{{ $t("timetable.import.from-link") }}</TabsTrigger
            >
          </TabsList>
          <TabsContent value="plot" class="mt-4">
            <TimetablePlotForm ref="plotForm" v-model="plotted" v-model:busy="plotting" :carrier="carrier" />
          </TabsContent>
          <TabsContent value="file" class="mt-4 grid gap-2 data-[state=inactive]:hidden">
            <label
              :for="`${id}-file`"
              class="grid cursor-pointer place-items-center gap-2 border border-dashed px-4 py-8 text-center transition-colors hover:border-primary hover:bg-muted/60"
              :class="dragging ? 'border-primary bg-primary/10' : 'border-border'"
              @dragover.prevent="dragging = true"
              @dragleave.prevent="dragging = false"
              @drop.prevent="drop"
            >
              <LucideUpload class="size-6 text-muted-foreground" aria-hidden="true" />
              <span class="text-sm font-medium">{{ fileName || $t("timetable.import.drop") }}</span>
              <span class="text-xs text-muted-foreground">{{ $t("timetable.import.drop-hint") }}</span>
            </label>
            <input :id="`${id}-file`" type="file" accept="application/json,.json" class="sr-only" @change="pick" />
            <p v-if="fileError" class="text-sm text-destructive">{{ fileError }}</p>
          </TabsContent>
          <TabsContent value="link" class="mt-4 grid gap-1.5 data-[state=inactive]:hidden">
            <Label :for="`${id}-link`">{{ $t("timetable.import.link") }}</Label>
            <Input :id="`${id}-link`" v-model="link" type="url" inputmode="url" placeholder="https://spansh.co.uk/fleet-carrier/results/…" :aria-invalid="(!!link && !linkValid) || undefined" />
            <p class="text-xs" :class="link && !linkValid ? 'text-destructive' : 'text-muted-foreground'">
              {{ $t(link && !linkValid ? "timetable.import.link-invalid" : "timetable.import.link-hint") }}
            </p>
          </TabsContent>
        </Tabs>

        <!-- What spansh plotted -->
        <div v-if="preview" class="grid gap-1 border border-border bg-muted/40 p-4">
          <p class="flex flex-wrap items-center gap-x-2 font-headline font-semibold">
            <template v-for="(system, index) in preview.systems" :key="index">
              <LucideArrowRight v-if="index" class="size-4 text-muted-foreground" aria-hidden="true" />
              <span>{{ system }}</span>
            </template>
          </p>
          <p class="hud-readout text-xs text-muted-foreground">
            {{ $tc("timetable.section.jumps", preview.jumps) }} · {{ $tn(Math.round(preview.distance)) }} ly
            <template v-if="estimate"> · ≈ {{ formatDuration(estimate) }}</template>
            <template v-if="preview.tritium"> · {{ $t("timetable.plot.tritium", { amount: $tn(preview.tritium) }) }}</template>
          </p>
          <a
            v-if="source === 'plot' && plotted"
            :href="spanshLink(plotted.job)"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-1 flex w-fit items-center gap-1.5 text-xs font-medium text-highlight hover:underline"
          >
            <LucideExternalLink class="size-3.5" aria-hidden="true" />
            {{ $t("timetable.plot.on-spansh") }}
          </a>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="grid gap-1.5">
            <Label :for="`${id}-name`">{{ $t("timetable.import.name") }}</Label>
            <Input
              :id="`${id}-name`"
              v-model="name"
              :maxlength="MAX_TIMETABLE_NAME"
              :placeholder="preview ? `${preview.systems[0]} → ${preview.systems.at(-1)}` : $ts('timetable.import.name-placeholder')"
            />
          </div>
          <div class="grid gap-1.5">
            <Label :for="`${id}-departure`">{{ $t("timetable.import.departure") }}</Label>
            <Input :id="`${id}-departure`" v-model="departure" type="datetime-local" />
          </div>
        </div>
        <p class="-mt-2 text-xs text-muted-foreground">{{ $t("timetable.import.departure-hint", { zone }) }}</p>

        <HudAlert v-if="replacing" variant="warning" :title="$ts('timetable.import.replaces-title')">{{ $t("timetable.import.replaces") }}</HudAlert>

        <DialogFooter class="gap-2">
          <Button type="button" variant="secondary" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button v-if="source === 'plot' && !plotted" type="submit" variant="primary" :disabled="plotting || !plotForm?.ready">
            <LucideLoaderCircle v-if="plotting" class="animate-spin" />
            <LucideRoute v-else />
            {{ $t("timetable.plot.submit") }}
          </Button>
          <Button v-else type="submit" variant="primary" :disabled="busy || !ready">
            <LucideTrainTrack />
            {{ $t("timetable.import.submit") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

// Gives one of the user's carriers a route: plotted by spansh from here, or imported from its JSON
// export or results link. A carrier has one active timetable; a new one takes its place.
const props = defineProps<{ carrierId?: string; countdown?: JumpCountdown | null }>();
const emit = defineEmits<{ imported: [timetable: Timetable] }>();
const open = defineModel<boolean>("open", { required: true });

/** As the API caps an export. */
const MAX_FILE_BYTES = 2 * 1024 * 1024;
/** A jump cycle without numbers: the countdown and about five minutes to plot the next. */
const TYPICAL_TURNAROUND = 5 * 60;

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { message } = useApiError();
const timetableApi = timetableRepository($api);
const id = useId();
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const busy = ref(false);
const carriers = ref<TimetableCarrierChoice[]>([]);
const carriersLoading = ref(false);
const carrierId = ref("");
const source = ref<"plot" | "file" | "link">("plot");
const plotForm = useTemplateRef("plotForm");
const plotted = ref<RoutePlot | null>(null);
const plotting = ref(false);
const spansh = ref<unknown>(null);
const fileName = ref("");
const fileError = ref("");
const dragging = ref(false);
const link = ref("");
const name = ref("");
const departure = ref("");

watch(open, async (isOpen) => {
  if (!isOpen) return;
  source.value = "plot";
  plotted.value = null;
  spansh.value = null;
  fileName.value = "";
  fileError.value = "";
  link.value = "";
  name.value = "";
  departure.value = "";
  carriersLoading.value = true;
  try {
    carriers.value = await timetableApi.importableCarriers();
    const preset = props.carrierId && carriers.value.find((carrier) => carrier.id === props.carrierId);
    carrierId.value = preset ? preset.id : carriers.value.length === 1 ? carriers.value[0]!.id : "";
  } catch (error) {
    toast.error(message(error));
  } finally {
    carriersLoading.value = false;
  }
});

const carrier = computed(() => carriers.value.find((choice) => choice.id === carrierId.value));
const filePreview = computed(() => previewSpansh(spansh.value));
/** The route about to be imported; a link's is only known to the API. */
const preview = computed(() => {
  if (source.value === "file") return filePreview.value && { ...filePreview.value, tritium: 0 };
  if (source.value === "plot") return plotted.value && { ...plotted.value, tritium: plotted.value.tritiumUsed };
  return null;
});
const linkValid = computed(() => isSpanshLink(link.value));
const replacing = computed(() => !!carrier.value?.activeTimetable);
const ready = computed(() => !!carrierId.value && (source.value === "link" ? linkValid.value : !!preview.value && preview.value.ready && preview.value.jumps > 0));

/** How long the route takes at today's countdown, without layovers. */
const estimate = computed(() => {
  if (!preview.value?.jumps) return null;
  const countdown = props.countdown?.now || 15 * 60;
  return preview.value.jumps * (countdown + TYPICAL_TURNAROUND);
});

async function read(file: File | undefined) {
  dragging.value = false;
  if (!file) return;
  fileName.value = file.name;
  fileError.value = "";
  spansh.value = null;
  if (file.size > MAX_FILE_BYTES) {
    fileError.value = $ts("timetable.import.file-too-large");
    return;
  }
  try {
    spansh.value = JSON.parse(await file.text());
  } catch {
    fileError.value = $ts("timetable.import.not-json");
    return;
  }
  const found = previewSpansh(spansh.value);
  if (!found || found.jumps < 1) fileError.value = $ts("timetable.import.not-route");
  else if (!found.ready) fileError.value = $ts("timetable.import.not-ready");
}

function pick(event: Event) {
  const input = event.target as HTMLInputElement;
  void read(input.files?.[0]);
  input.value = "";
}

function drop(event: DragEvent) {
  void read(event.dataTransfer?.files?.[0]);
}

async function submit() {
  if (source.value === "plot" && !plotted.value) return plotForm.value?.plot();
  if (!ready.value) return;
  const body: ImportTimetableBody = { carrierId: carrierId.value, departAt: fromLocalInput(departure.value) };
  if (source.value === "file") body.spansh = spansh.value;
  else body.spanshUrl = plotted.value && source.value === "plot" ? plotted.value.job : link.value.trim();
  if (name.value.trim()) body.name = name.value.trim();
  busy.value = true;
  try {
    const timetable = await timetableApi.importRoute(body);
    open.value = false;
    emit("imported", timetable);
  } catch (error) {
    toast.error(message(error));
  } finally {
    busy.value = false;
  }
}
</script>
