<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent class="max-h-[92vh] max-w-3xl grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden" @interact-outside="(event) => busy && event.preventDefault()">
      <DialogHeader>
        <HudSectionLabel>{{ $t("upload.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("upload.title") }}</DialogTitle>
        <DialogDescription>{{ $t("upload.description") }}</DialogDescription>
      </DialogHeader>

      <div class="-mx-1 grid min-h-0 content-start gap-5 overflow-y-auto px-1">
        <!-- Drop zone -->
        <div
          :class="[
            'relative grid place-items-center gap-2 border border-dashed px-6 py-8 text-center transition-colors',
            dragging ? 'border-primary bg-primary/10' : 'border-primary/40',
            busy && 'pointer-events-none opacity-50',
          ]"
          @dragenter.prevent="dragging = true"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="onDragLeave"
          @drop.prevent="onDrop"
        >
          <LucideImageUp class="size-8 text-highlight" aria-hidden="true" />
          <p class="text-sm">
            {{ $t("upload.drop") }}
            <button type="button" class="font-medium text-highlight underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none" :disabled="busy" @click="picker?.click()">
              {{ $t("upload.choose") }}
            </button>
          </p>
          <p class="hud-readout text-[0.6875rem] text-muted-foreground">{{ $t("upload.limits") }}</p>
          <input ref="picker" type="file" class="sr-only" tabindex="-1" aria-hidden="true" multiple :accept="GALLERY_UPLOAD_TYPES.join(',')" @change="onPick" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <GalleryPicker id="gallery-upload-album" v-model="albumId" :label="$ts('form.album')" :none-label="$ts('no-album')" :options="albumOptions" :disabled="busy" />
          <GalleryPicker id="gallery-upload-carrier" v-model="carrierId" :label="$ts('form.carrier')" :none-label="$ts('form.no-carrier')" :options="carrierOptions" :disabled="busy" />
        </div>

        <!-- Files -->
        <ul v-if="entries.length" class="grid gap-2" :aria-label="$ts('upload.files')">
          <li
            v-for="entry in entries"
            :key="entry.key"
            :class="['grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 bg-card p-2', entry.status === 'error' && 'shadow-[inset_2px_0_0_var(--destructive)]']"
          >
            <img v-if="entry.preview" :src="entry.preview" alt="" class="aspect-[16/10] w-full bg-muted object-cover" @error="dropPreview(entry)" />
            <span v-else class="flex aspect-[16/10] w-full items-center justify-center bg-muted text-muted-foreground"><LucideImageOff class="size-5" aria-hidden="true" /></span>
            <div class="grid min-w-0 gap-1.5">
              <div class="flex min-w-0 items-baseline gap-2">
                <span class="truncate text-sm">{{ entry.file.name }}</span>
                <span class="hud-readout shrink-0 text-[0.6875rem] text-muted-foreground">{{ formatSize(entry.file.size) }}</span>
              </div>
              <Input
                v-if="entry.status === 'queued' || (entry.status === 'error' && entry.retryable)"
                v-model="entry.title"
                maxlength="120"
                autocomplete="off"
                class="h-8"
                :placeholder="$ts('upload.title-placeholder')"
                :aria-label="$ts('upload.title-for', { name: entry.file.name })"
              />
              <div
                v-else-if="entry.status === 'uploading'"
                class="grid gap-1"
                role="progressbar"
                :aria-valuenow="Math.round(entry.progress * 100)"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="entry.file.name"
              >
                <div class="hud-bar">
                  <div class="h-full shrink-0 bg-primary motion-safe:transition-[width] motion-safe:duration-200" :style="{ width: `${entry.progress * 100}%` }" />
                </div>
                <span class="hud-readout text-[0.6875rem] text-muted-foreground">
                  {{ entry.progress < 1 ? $t("upload.sending", { percent: Math.round(entry.progress * 100) }) : $t("upload.processing") }}
                </span>
              </div>
              <p v-else-if="entry.status === 'done'" class="truncate text-xs text-success">{{ entry.title || $t("upload.done") }}</p>
              <p v-if="entry.status === 'error'" class="text-xs text-destructive" role="alert">{{ entry.error }}</p>
            </div>
            <div class="flex items-center">
              <LucideCircleCheck v-if="entry.status === 'done'" class="size-5 text-success" :aria-label="$ts('upload.done')" />
              <LucideLoaderCircle v-else-if="entry.status === 'uploading'" class="size-5 animate-spin text-highlight" aria-hidden="true" />
              <Button v-else variant="ghost" size="icon" class="size-8" :disabled="busy" :aria-label="$ts('upload.remove', { name: entry.file.name })" @click="remove(entry)">
                <LucideX />
              </Button>
            </div>
          </li>
        </ul>
      </div>

      <p v-if="quotaError" class="text-sm text-destructive" role="alert">{{ quotaError }}</p>

      <DialogFooter class="items-center gap-2">
        <p v-if="entries.length" class="hud-readout mr-auto text-xs text-muted-foreground" role="status">
          {{ $t("upload.summary", { done: doneCount, total: entries.length }) }}
        </p>
        <Button type="button" variant="ghost" @click="close">{{ busy ? $t("upload.stop") : $t("common.close") }}</Button>
        <Button type="button" variant="primary" :disabled="busy || !pending.length" @click="start">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          <LucideUpload v-else />
          {{ $tc("upload.start", pending.length) }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

// Upload one or more screenshots, one after another, with progress. Members and staff.
const props = defineProps<{ albums: GalleryAlbum[]; carriers: Carrier[]; defaultAlbumId?: string | null; defaultCarrierId?: string | null }>();
const emit = defineEmits<{ uploaded: [images: GalleryImage[]] }>();
const open = defineModel<boolean>("open", { required: true });

const { $ts, $tc, $tn } = useI18n();
const { message } = useApiError();
const { upload } = useGalleryUpload();
const uploadQuota = useUploadQuota();

type Entry = {
  key: number;
  file: File;
  preview: string;
  title: string;
  status: "queued" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
  /** False for files the API would refuse anyway (type, size). */
  retryable: boolean;
};

const entries = ref<Entry[]>([]);
const albumId = ref<string | null>(null);
const carrierId = ref<string | null>(null);
const busy = ref(false);
/** Set when the files picked are more than the hourly limit allows: the batch doesn't start. */
const quotaError = ref<string | null>(null);
const dragging = ref(false);
const picker = ref<HTMLInputElement | null>(null);
let nextKey = 0;
let controller: AbortController | null = null;

const albumOptions = computed(() => galleryAlbumOptions(props.albums));
const carrierOptions = computed(() => galleryCarrierOptions(props.carriers));
const pending = computed(() => entries.value.filter((entry) => entry.status === "queued" || (entry.status === "error" && entry.retryable)));
const doneCount = computed(() => entries.value.filter((entry) => entry.status === "done").length);

// Each time the dialog opens: the page's current album and carrier filter as the defaults.
watch(open, (isOpen) => {
  if (!isOpen) return;
  albumId.value = props.defaultAlbumId ?? null;
  carrierId.value = props.defaultCarrierId ?? null;
});

function addFiles(files: Iterable<File>) {
  for (const file of files) {
    const entry: Entry = { key: nextKey++, file, preview: URL.createObjectURL(file), title: "", status: "queued", progress: 0, retryable: true };
    if (!GALLERY_UPLOAD_TYPES.includes(file.type)) Object.assign(entry, { status: "error", retryable: false, error: $ts("errors.M1001") });
    else if (file.size > GALLERY_UPLOAD_MAX_BYTES) Object.assign(entry, { status: "error", retryable: false, error: $ts("upload.too-large") });
    entries.value.push(entry);
  }
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.files) addFiles(input.files);
  input.value = "";
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  if (event.dataTransfer?.files) addFiles(event.dataTransfer.files);
}

function onDragLeave(event: DragEvent) {
  // Leaving for a child element is not leaving the zone.
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) dragging.value = false;
}

/** The browser can't show it (not an image after all): an icon instead. */
function dropPreview(entry: Entry) {
  URL.revokeObjectURL(entry.preview);
  entry.preview = "";
}

function remove(entry: Entry) {
  quotaError.value = null;
  if (entry.preview) URL.revokeObjectURL(entry.preview);
  entries.value = entries.value.filter((item) => item !== entry);
}

async function start() {
  busy.value = true;
  quotaError.value = null;
  // Refused up front rather than stopping halfway at the limit. Admins have none.
  const quota = await uploadQuota.load();
  if (quota && exceedsUploadQuota(quota, pending.value.length)) {
    quotaError.value = `${uploadQuota.exceededMessage(quota, pending.value.length)} ${$ts("upload.quota-hint")}`;
    busy.value = false;
    return;
  }
  controller = new AbortController();
  const uploaded: GalleryImage[] = [];
  const fields = { albumId: albumId.value ?? undefined, carrierId: carrierId.value ?? undefined };
  for (const entry of pending.value) {
    if (controller.signal.aborted) break;
    entry.status = "uploading";
    entry.progress = 0;
    entry.error = undefined;
    try {
      const image = await upload(entry.file, { ...fields, title: entry.title.trim() || undefined }, (fraction) => (entry.progress = fraction), controller.signal);
      entry.status = "done";
      uploaded.push(image);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        entry.status = "queued";
        break;
      }
      entry.status = "error";
      entry.error = getHttpStatus(error) === 413 && !getApiError(error) ? $ts("upload.too-large") : message(error);
      // The file itself was refused: sending it again won't help.
      if (getHttpStatus(error) === 413 || isApiError(error, "M1001", "M1002", "M1003")) entry.retryable = false;
      // A wrong album or carrier, or the hourly limit, fails every file the same way: stop there.
      if (isApiError(error, "G2002", "G2003", "G4001", "M5002", "M9001")) break;
    }
  }
  busy.value = false;
  controller = null;
  if (uploaded.length) emit("uploaded", uploaded);
  if (uploaded.length && entries.value.every((entry) => entry.status === "done")) {
    toast.success($tc("upload.success", uploaded.length));
    reset();
    open.value = false;
  }
}

function reset() {
  quotaError.value = null;
  for (const entry of entries.value) if (entry.preview) URL.revokeObjectURL(entry.preview);
  entries.value = [];
}

function close() {
  if (busy.value) controller?.abort();
  else onOpenChange(false);
}

function onOpenChange(value: boolean) {
  if (!value && busy.value) return;
  if (!value) reset();
  open.value = value;
}

onBeforeUnmount(() => {
  controller?.abort();
  reset();
});

function formatSize(bytes: number) {
  return bytes >= 1 << 20 ? `${$tn(bytes / (1 << 20), { maximumFractionDigits: 1 })} MB` : `${$tn(Math.ceil(bytes / 1024))} KB`;
}
</script>
