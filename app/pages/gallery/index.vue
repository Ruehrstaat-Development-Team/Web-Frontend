<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="GAL" :description="$ts('description')">
    <template #readout>
      <HudStat :label="$ts('stat-images')" :value="loading ? null : `${$tn(items.length)}${nextCursor ? '+' : ''}`" size="lg" tone="highlight" align="end" />
    </template>
    <template v-if="isMember" #buttons>
      <Button variant="primary" @click="uploadOpen = true">
        <LucideUpload />
        {{ $t("upload.open") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-8">
      <GalleryAlbumRail v-if="albums" v-model="album" :albums="albums" :manage="isStaff" @create="editAlbum(null)" @edit="editAlbum" @delete="confirmDeleteAlbum" />
      <div v-else class="flex gap-2 overflow-hidden" aria-hidden="true">
        <Skeleton v-for="n in 4" :key="n" class="h-36 w-44 shrink-0 rounded-none" />
      </div>

      <section class="grid gap-4" aria-labelledby="gallery-results">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <HudSectionLabel id="gallery-results" as="h2" :code="selectedAlbum ? String(selectedAlbum.imageCount).padStart(2, '0') : undefined">{{ heading }}</HudSectionLabel>
          <button
            v-if="carrier"
            type="button"
            class="group inline-flex h-7 items-center gap-2 border border-primary/40 bg-primary/10 pr-1.5 pl-2.5 text-xs text-highlight transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            :aria-label="$ts('carrier-filter.remove', { name: carrierName })"
            @click="clearCarrier"
          >
            <LucideRocket class="size-3.5" aria-hidden="true" />
            <span class="hud-label">{{ $t("carrier-filter.label") }}</span>
            <span class="max-w-48 truncate font-medium">{{ carrierName }}</span>
            <LucideX class="size-3.5 opacity-70 group-hover:opacity-100" aria-hidden="true" />
          </button>
        </div>
        <p v-if="selectedAlbum?.description" class="-mt-1 max-w-3xl text-sm text-muted-foreground">{{ selectedAlbum.description }}</p>

        <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
          {{ message(error) }}
          <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="load()">{{ $t("retry") }}</Button>
        </HudAlert>

        <div v-else-if="loading" class="flex flex-wrap gap-1.5" aria-hidden="true">
          <Skeleton v-for="n in 10" :key="n" class="h-36 grow rounded-none sm:h-44" :style="{ flexBasis: `${[14, 10, 18, 12, 16][n % 5]}rem` }" />
        </div>

        <div v-else-if="!items.length" class="grid place-items-center gap-4 py-16 text-center">
          <LucideImages class="size-10 text-muted-foreground" aria-hidden="true" />
          <template v-if="filtered">
            <p class="max-w-md text-muted-foreground">{{ $t(selectedAlbum && !carrier ? "empty-album" : "empty-filtered") }}</p>
            <Button variant="secondary" @click="showAll">{{ $t("show-all") }}</Button>
          </template>
          <template v-else>
            <p class="max-w-md text-muted-foreground">{{ $t(isMember ? "empty-member" : isLoggedIn ? "empty" : "empty-visitor") }}</p>
            <Button v-if="isMember" variant="primary" @click="uploadOpen = true">
              <LucideUpload />
              {{ $t("upload.open") }}
            </Button>
          </template>
        </div>

        <template v-else>
          <GalleryGrid :items="items" @open="openImage" />
          <div v-if="nextCursor" class="flex justify-center pt-4">
            <Button variant="secondary" :disabled="loadingMore" @click="loadMore()">
              <LucideLoaderCircle v-if="loadingMore" class="animate-spin" />
              {{ $t("load-more") }}
            </Button>
          </div>
        </template>
      </section>
    </div>
  </PageContent>

  <GalleryLightbox
    v-model="lightboxIndex"
    :items="items"
    :albums="albums ?? []"
    :carriers="carriers ?? []"
    :has-more="!!nextCursor"
    :loading-more="loadingMore"
    :load-more="loadMore"
    @updated="onImageUpdated"
    @deleted="onImageDeleted"
    @albums-changed="refreshAlbums()"
  />
  <GalleryUploadDialog
    v-if="isMember"
    v-model:open="uploadOpen"
    :albums="albums ?? []"
    :carriers="carriers ?? []"
    :default-album-id="album === 'all' || album === 'none' ? null : album"
    :default-carrier-id="carrier"
    @uploaded="onUploaded"
  />
  <GalleryAlbumDialog v-if="isStaff" v-model:open="albumDialogOpen" :album="albumBeingEdited" @saved="onAlbumSaved" />
  <AdminConfirmDialog v-model="confirmRequest" />
</template>

<script lang="ts" setup>
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const galleryApi = galleryRepository($api);
const carrierApi = carrierRepository($api);
const { ready, isLoggedIn, isMember, isStaff } = useAuth();
const { message, toastError } = useApiError();
const route = useRoute();
const router = useRouter();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

// --- Filters: album, carrier and the open image live in the URL, so a view can be shared -----------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const queryId = (value: unknown) => (typeof value === "string" && UUID.test(value) ? value : null);

/** "all", "none" or an album ID. */
const album = computed<string>({
  get: () => (route.query.album === "none" ? "none" : (queryId(route.query.album) ?? "all")),
  set: (value) => router.replace({ query: { ...route.query, album: value === "all" ? undefined : value, image: undefined } }),
});
const carrier = computed(() => queryId(route.query.carrier));
const filtered = computed(() => album.value !== "all" || !!carrier.value);

function clearCarrier() {
  router.replace({ query: { ...route.query, carrier: undefined, image: undefined } });
}
function showAll() {
  router.replace({ query: {} });
}

// --- Albums and carriers ------------------------------------------------------------------------------
const { data: albums, refresh: refreshAlbums } = useAsyncData(
  "gallery-albums",
  async () => {
    await ready();
    return galleryApi.listAlbums(isLoggedIn.value);
  },
  { lazy: true, default: () => null, watch: [isLoggedIn] }
);
/** For the album and carrier pickers and the carrier filter's name. */
const { data: carriers } = useAsyncData("gallery-carriers", () => carrierApi.getPublicCarriers(), { lazy: true, default: () => null });

const selectedAlbum = computed(() => albums.value?.find((entry) => entry.id === album.value) ?? null);
const heading = computed(() => {
  if (album.value === "none") return $ts("no-album");
  if (album.value !== "all") return selectedAlbum.value?.title ?? $ts("album.unknown");
  return $ts("all-images");
});
const carrierName = computed(() => {
  const id = carrier.value;
  return carriers.value?.find((entry) => entry.id === id)?.name ?? items.value.find((item) => item.carrier?.id === id)?.carrier?.name ?? "…";
});

// --- Images: the first page for the current filter, then "load more" with the cursor -------------------
const items = ref<GalleryImage[]>([]);
const nextCursor = ref<string | null>(null);
const loading = ref(true);
const loadingMore = ref(false);
const error = ref<unknown>(null);
/** Bumped by every new first-page load, so answers for an older filter are dropped. */
let generation = 0;

function listQuery(): GalleryImageQuery {
  return { album: album.value === "all" ? undefined : album.value, carrier: carrier.value ?? undefined };
}

async function load() {
  const current = ++generation;
  loading.value = true;
  error.value = null;
  try {
    const page = await galleryApi.listImages(listQuery(), isLoggedIn.value);
    if (current !== generation) return;
    items.value = page.items;
    nextCursor.value = page.nextCursor;
    openFromQuery();
  } catch (err) {
    if (current === generation) error.value = err;
  } finally {
    if (current === generation) loading.value = false;
  }
}

async function loadMore() {
  const cursor = nextCursor.value;
  if (!cursor || loadingMore.value) return;
  const current = generation;
  loadingMore.value = true;
  try {
    const page = await galleryApi.listImages({ ...listQuery(), cursor }, isLoggedIn.value);
    if (current !== generation) return;
    const known = new Set(items.value.map((item) => item.id));
    items.value.push(...page.items.filter((item) => !known.has(item.id)));
    nextCursor.value = page.nextCursor;
  } catch (err) {
    toastError(err);
  } finally {
    loadingMore.value = false;
  }
}

// Wait for the restored session, so a signed-in user doesn't load the visitor list first.
const sessionKnown = ref(false);
ready().then(() => (sessionKnown.value = true));
watch([album, carrier, isLoggedIn, sessionKnown], () => sessionKnown.value && load(), { immediate: true });

// --- Lightbox -------------------------------------------------------------------------------------------
const lightboxIndex = ref<number | null>(null);

function openImage(index: number) {
  lightboxIndex.value = index;
}

/** `?image=<id>` (links from a carrier page, shared links) opens that image once it's loaded. */
function openFromQuery() {
  const id = queryId(route.query.image);
  const index = id ? items.value.findIndex((item) => item.id === id) : -1;
  lightboxIndex.value = index === -1 ? null : index;
}

watch(lightboxIndex, (index) => {
  const id = index === null ? undefined : items.value[index]?.id;
  if (route.query.image !== id) router.replace({ query: { ...route.query, image: id } });
  // Edits can move an image out of the current filter; it leaves the grid once the lightbox closes.
  if (index === null) items.value = items.value.filter((item) => galleryImageMatches(item, album.value, carrier.value));
});

function onImageUpdated(saved: GalleryImage) {
  const index = items.value.findIndex((item) => item.id === saved.id);
  if (index !== -1) items.value[index] = saved;
}

function onImageDeleted(deleted: GalleryImage) {
  items.value = items.value.filter((item) => item.id !== deleted.id);
}

// --- Upload ---------------------------------------------------------------------------------------------
const uploadOpen = ref(false);

function onUploaded() {
  refreshAlbums();
  load();
}

// --- Albums (staff) -------------------------------------------------------------------------------------
const albumDialogOpen = ref(false);
const albumBeingEdited = ref<GalleryAlbum | null>(null);
const confirmRequest = ref<ConfirmRequest | null>(null);

function editAlbum(target: GalleryAlbum | null) {
  albumBeingEdited.value = target;
  albumDialogOpen.value = true;
}

async function onAlbumSaved(saved: GalleryAlbum) {
  await refreshAlbums();
  if (!albumBeingEdited.value) album.value = saved.id;
}

function confirmDeleteAlbum(target: GalleryAlbum) {
  confirmRequest.value = {
    title: $ts("album.delete-title", { title: target.title }),
    description: $ts("album.delete-description"),
    confirmLabel: $ts("album.delete"),
    destructive: true,
    action: async () => {
      await galleryApi.deleteAlbum(target.id);
      if (album.value === target.id) album.value = "all";
      else load();
      await refreshAlbums();
      return true;
    },
  };
}
</script>
