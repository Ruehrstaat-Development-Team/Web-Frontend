<template>
  <Dialog :open="!!image" @update:open="(value) => !value && close()">
    <DialogContent class="max-h-[96dvh] max-w-[min(96vw,112rem)] gap-0 overflow-y-auto p-0 focus:outline-none sm:p-0 lg:overflow-hidden">
      <div v-if="image" class="grid [--stage-h:52dvh] lg:grid-cols-[minmax(0,1fr)_23rem] lg:[--stage-h:min(80dvh,64rem)]">
        <!-- Stage -->
        <div class="relative flex items-center justify-center bg-background/70 px-4 pt-12 pb-10 sm:px-16 sm:py-8 lg:h-[calc(var(--stage-h)+4rem)]">
          <figure
            v-if="image.image"
            class="relative bg-muted bg-cover bg-center"
            :style="{ aspectRatio: String(ratio), width: `min(100%, calc(var(--stage-h) * ${ratio}))`, backgroundImage: `url('${mediaUrl(image.image.urls.thumb)}')` }"
          >
            <img :key="image.id" :src="mediaUrl(image.image.urls.display)" :alt="image.title || image.description" class="size-full object-contain" />
            <GalleryReticle locked :inset="-10" />
          </figure>
          <div v-else class="grid place-items-center gap-2 text-muted-foreground">
            <LucideImageOff class="size-10" aria-hidden="true" />
            <p class="text-sm">{{ $t("lightbox.file-missing") }}</p>
          </div>

          <Button
            variant="default"
            size="icon"
            class="absolute top-1/2 left-2 -translate-y-1/2 bg-background/80 backdrop-blur-sm"
            :disabled="!hasPrevious"
            :aria-label="$ts('lightbox.previous')"
            @click="step(-1)"
          >
            <LucideChevronLeft />
          </Button>
          <Button
            variant="default"
            size="icon"
            class="absolute top-1/2 right-2 -translate-y-1/2 bg-background/80 backdrop-blur-sm"
            :disabled="!hasNext || loadingMore"
            :aria-label="$ts('lightbox.next')"
            @click="step(1)"
          >
            <LucideLoaderCircle v-if="loadingMore" class="animate-spin" />
            <LucideChevronRight v-else />
          </Button>
          <p class="hud-readout absolute bottom-2 left-4 text-xs text-muted-foreground" aria-live="polite">
            {{ String((index ?? 0) + 1).padStart(2, "0") }} / {{ String(items.length).padStart(2, "0") }}{{ hasMore ? "+" : "" }}
          </p>
        </div>

        <!-- Details -->
        <aside class="flex min-h-0 flex-col gap-6 border-t border-border p-6 lg:max-h-[calc(var(--stage-h)+4rem)] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <div class="grid gap-3 pr-6">
            <div class="flex flex-wrap items-center gap-2">
              <HudSectionLabel code="IMG">{{ $t("lightbox.label") }}</HudSectionLabel>
              <Badge v-if="image.hidden" variant="warning">
                <LucideEyeOff aria-hidden="true" />
                {{ $t("hidden") }}
              </Badge>
            </div>
            <DialogTitle class="font-headline text-xl leading-tight font-bold tracking-tight uppercase">
              {{ image.title || $t("image-by", { name: image.uploader?.cmdrName ?? $ts("unknown-cmdr") }) }}
            </DialogTitle>
            <DialogDescription v-if="image.description" class="text-sm whitespace-pre-line text-muted-foreground">{{ image.description }}</DialogDescription>
            <DialogDescription v-else class="sr-only">{{ $t("lightbox.description") }}</DialogDescription>
          </div>

          <GalleryImageForm v-if="editing" :key="image.id" :image="image" :albums="albums" :carriers="carriers" @cancel="editing = false" @saved="onSaved" />

          <template v-else>
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 text-sm">
              <dt class="hud-label pt-0.5 text-muted-foreground">CMDR</dt>
              <dd class="truncate">{{ image.uploader?.cmdrName ?? $t("unknown-cmdr") }}</dd>
              <template v-if="image.carrier">
                <dt class="hud-label pt-0.5 text-muted-foreground">{{ $t("lightbox.carrier") }}</dt>
                <dd class="min-w-0">
                  <i18n-link
                    :to="{ name: 'carrier-id', params: { id: image.carrier.id } }"
                    class="group inline-flex max-w-full items-baseline gap-2 text-highlight hover:underline focus-visible:underline focus-visible:outline-none"
                  >
                    <span class="truncate">{{ image.carrier.name }}</span>
                    <span class="hud-readout shrink-0 text-xs text-muted-foreground">{{ image.carrier.callsign }}</span>
                  </i18n-link>
                </dd>
              </template>
              <template v-if="album">
                <dt class="hud-label pt-0.5 text-muted-foreground">{{ $t("lightbox.album") }}</dt>
                <dd class="truncate">{{ album.title }}</dd>
              </template>
              <dt class="hud-label pt-0.5 text-muted-foreground">{{ $t("lightbox.uploaded") }}</dt>
              <dd class="hud-readout">{{ $td(image.createdAt, { dateStyle: "medium", timeStyle: "short" }) }}</dd>
              <template v-if="image.image">
                <dt class="hud-label pt-0.5 text-muted-foreground">{{ $t("lightbox.resolution") }}</dt>
                <dd class="hud-readout">{{ image.image.width }} × {{ image.image.height }}</dd>
              </template>
            </dl>

            <div class="mt-auto grid gap-2">
              <a v-if="image.image" :href="mediaUrl(image.image.urls.original)" target="_blank" rel="noopener" :class="buttonVariants({ variant: 'secondary' })">
                <LucideExternalLink aria-hidden="true" />
                {{ $t("lightbox.open-original") }}
              </a>
              <template v-if="canEdit">
                <div class="grid grid-cols-2 gap-2">
                  <Button variant="outline" :disabled="busy" @click="editing = true">
                    <LucidePen />
                    {{ $t("common.edit") }}
                  </Button>
                  <Button variant="outline" :disabled="busy" class="text-destructive hover:text-destructive" @click="confirmingDelete = true">
                    <LucideTrash2 />
                    {{ $t("common.delete") }}
                  </Button>
                </div>
              </template>
              <template v-if="isStaff">
                <Button variant="outline" :disabled="busy" @click="toggleHidden">
                  <component :is="image.hidden ? LucideEye : LucideEyeOff" />
                  {{ $t(image.hidden ? "lightbox.unhide" : "lightbox.hide") }}
                </Button>
                <Button v-if="album" variant="outline" :disabled="busy || isCover" @click="setCover">
                  <component :is="isCover ? LucideCheck : LucideImagePlay" />
                  {{ $t(isCover ? "lightbox.is-cover" : "lightbox.set-cover") }}
                </Button>
              </template>

              <div v-if="confirmingDelete" class="grid gap-3 border-l-2 border-destructive bg-destructive/10 p-3" role="alertdialog" aria-labelledby="gallery-delete-question">
                <p id="gallery-delete-question" class="text-sm">{{ $t("lightbox.delete-question") }}</p>
                <div class="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" :disabled="busy" @click="confirmingDelete = false">{{ $t("common.cancel") }}</Button>
                  <Button variant="destructive" size="sm" :disabled="busy" @click="remove">
                    <LucideLoaderCircle v-if="busy" class="animate-spin" />
                    {{ $t("lightbox.delete-confirm") }}
                  </Button>
                </div>
              </div>
              <HudAlert v-if="actionError" variant="error">{{ actionError }}</HudAlert>
            </div>
          </template>
        </aside>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { LucideCheck, LucideEye, LucideEyeOff, LucideImagePlay } from "@lucide/vue";
import { useEventListener } from "@vueuse/core";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";

// Full-size view of the loaded images, with ←/→ to step through them. The uploader and staff edit or
// delete here; staff also hide images and pick album covers.
const props = defineProps<{
  items: GalleryImage[];
  albums: GalleryAlbum[];
  carriers: Carrier[];
  hasMore: boolean;
  loadingMore: boolean;
  /** Loads the next page; stepping past the last loaded image calls it. */
  loadMore: () => Promise<void>;
}>();
const emit = defineEmits<{ updated: [image: GalleryImage]; deleted: [image: GalleryImage]; "albums-changed": [] }>();
/** Position in `items`; null closes the lightbox. */
const index = defineModel<number | null>({ required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const galleryApi = galleryRepository($api);
const { user, isStaff } = useAuth();
const { message } = useApiError();
const mediaUrl = useMediaUrl();

const image = computed(() => (index.value === null ? null : (props.items[index.value] ?? null)));
const ratio = computed(() => (image.value?.image ? image.value.image.width / image.value.image.height : 16 / 9));
const album = computed(() => (image.value?.albumId ? (props.albums.find((entry) => entry.id === image.value!.albumId) ?? null) : null));
const isCover = computed(() => !!album.value && album.value.coverImageId === image.value?.id);
const canEdit = computed(() => !!image.value && (isStaff.value || (!!user.value && image.value.uploader?.id === user.value.id)));
const hasPrevious = computed(() => (index.value ?? 0) > 0);
const hasNext = computed(() => index.value !== null && (index.value < props.items.length - 1 || props.hasMore));

const editing = ref(false);
const confirmingDelete = ref(false);
const busy = ref(false);
const actionError = ref<string | null>(null);

watch(
  () => image.value?.id,
  () => {
    editing.value = false;
    confirmingDelete.value = false;
    actionError.value = null;
    preloadNeighbours();
  }
);

// The list shrank (an image was deleted): stay in range, or close when nothing is left.
watch(
  () => props.items.length,
  (length) => {
    if (index.value === null) return;
    if (!length) index.value = null;
    else if (index.value >= length) index.value = length - 1;
  }
);

function close() {
  index.value = null;
}

async function step(delta: number) {
  if (index.value === null) return;
  const target = index.value + delta;
  if (target < 0) return;
  if (target >= props.items.length) {
    if (!props.hasMore || props.loadingMore) return;
    await props.loadMore();
    if (target >= props.items.length) return;
  }
  index.value = target;
}

/** Warm the cache for the images ←/→ go to. */
function preloadNeighbours() {
  if (index.value === null || !import.meta.client) return;
  for (const neighbour of [props.items[index.value - 1], props.items[index.value + 1]]) {
    if (neighbour?.image) new Image().src = mediaUrl(neighbour.image.urls.display);
  }
}

const TYPING = 'input, textarea, select, [contenteditable="true"], [role="listbox"], [role="combobox"], [role="menu"]';
useEventListener(import.meta.client ? window : undefined, "keydown", (event: KeyboardEvent) => {
  if (index.value === null || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof Element && event.target.closest(TYPING)) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    step(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    step(1);
  }
});

function onSaved(saved: GalleryImage) {
  editing.value = false;
  emit("updated", saved);
  // The album may have changed, and with it the counts and covers.
  emit("albums-changed");
}

async function run(action: () => Promise<void>) {
  busy.value = true;
  actionError.value = null;
  try {
    await action();
  } catch (error) {
    actionError.value = message(error);
  } finally {
    busy.value = false;
  }
}

function toggleHidden() {
  const current = image.value;
  if (!current) return;
  return run(async () => {
    const saved = await galleryApi.updateImage(current.id, { hidden: !current.hidden });
    emit("updated", saved);
    emit("albums-changed");
    toast.success($ts(saved.hidden ? "lightbox.hidden-toast" : "lightbox.unhidden-toast"));
  });
}

function setCover() {
  const current = image.value;
  const target = album.value;
  if (!current || !target) return;
  return run(async () => {
    await galleryApi.updateAlbum(target.id, { coverImageId: current.id });
    emit("albums-changed");
    toast.success($ts("lightbox.cover-toast", { title: target.title }));
  });
}

function remove() {
  const current = image.value;
  if (!current) return;
  return run(async () => {
    await galleryApi.deleteImage(current.id);
    confirmingDelete.value = false;
    emit("deleted", current);
    emit("albums-changed");
    toast.success($ts("lightbox.deleted-toast"));
  });
}
</script>
