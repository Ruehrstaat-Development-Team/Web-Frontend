<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')" back-navigation-name="information" />

  <PageContent class="pb-16">
    <div class="grid items-start gap-8 @5xl/main:grid-cols-[minmax(0,1fr)_22rem]">
      <div class="grid min-w-0 gap-6">
        <!-- Result of the last import -->
        <HudPanel v-if="result" rail :label="$ts('result.label')" :title="$tc('result.title', result.documents.length)" :icon="LucideCircleCheck">
          <ul class="grid gap-2">
            <li v-for="doc in result.documents" :key="doc.id" class="flex flex-wrap items-center gap-3 bg-background/40 px-3 py-2">
              <component :is="infoCategoryIcon(doc.category)" class="size-4 shrink-0 text-highlight" aria-hidden="true" />
              <i18n-link :to="{ name: 'information-id', params: { id: doc.id } }" class="min-w-0 flex-1 truncate font-medium hover:text-highlight hover:underline">{{ doc.title }}</i18n-link>
              <InformationVisibilityBadge :visibility="doc.visibility" />
              <i18n-link :to="{ name: 'information-id-edit', params: { id: doc.id } }" :class="buttonVariants({ variant: 'tertiary', size: 'sm' })">
                <LucidePen aria-hidden="true" />
                {{ $t("common.edit") }}
              </i18n-link>
            </li>
          </ul>

          <div v-if="result.uploads.length" class="mt-5 grid gap-2">
            <HudSectionLabel as="h3">{{ $t("result.images", { done: uploadsDone, total: result.uploads.length }) }}</HudSectionLabel>
            <ul class="grid gap-1.5 text-sm">
              <li v-for="upload in result.uploads" :key="upload.blockId" class="flex items-start gap-2">
                <LucideCircleCheck v-if="upload.status === 'done'" class="mt-0.5 size-4 shrink-0 text-success" :aria-label="$ts('result.image-done')" />
                <LucideLoaderCircle v-else-if="upload.status === 'uploading'" class="mt-0.5 size-4 shrink-0 animate-spin text-highlight" aria-hidden="true" />
                <LucideCircleX v-else-if="upload.status === 'error'" class="mt-0.5 size-4 shrink-0 text-destructive" :aria-label="$ts('result.image-failed')" />
                <LucideClock v-else class="mt-0.5 size-4 shrink-0 text-muted-foreground" :aria-label="$ts('result.image-queued')" />
                <span class="min-w-0">
                  <span class="break-all">{{ upload.file.name }}</span>
                  <span class="text-muted-foreground"> → {{ upload.title }}</span>
                  <span v-if="upload.error" class="block text-xs text-destructive" role="alert">{{ upload.error }}</span>
                </span>
              </li>
            </ul>
            <p v-if="uploadsFailed" class="text-xs text-muted-foreground">{{ $t("result.images-failed-hint") }}</p>
          </div>
        </HudPanel>

        <!-- Drop zone -->
        <div
          :class="[
            'relative grid place-items-center gap-3 border border-dashed px-6 py-10 text-center transition-colors',
            dragging ? 'border-primary bg-primary/10' : 'border-primary/40',
            busy && 'pointer-events-none opacity-50',
          ]"
          @dragenter.prevent="dragging = true"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="onDragLeave"
          @drop.prevent="onDrop"
        >
          <LucideFileUp class="size-8 text-highlight" aria-hidden="true" />
          <p class="max-w-lg text-sm">
            {{ $t("drop.text") }}
            <button type="button" class="font-medium text-highlight underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none" :disabled="busy" @click="picker?.click()">
              {{ $t("drop.choose") }}
            </button>
          </p>
          <p class="hud-readout text-[0.6875rem] text-muted-foreground">{{ $t("drop.limits") }}</p>
          <Button variant="secondary" size="sm" :disabled="busy" @click="pasteOpen = true">
            <LucideClipboardPaste aria-hidden="true" />
            {{ $t("paste.open") }}
          </Button>
          <input ref="picker" type="file" class="sr-only" tabindex="-1" aria-hidden="true" multiple :accept="ACCEPT" @change="onPick" />
        </div>

        <HudAlert v-if="rejected.length" variant="error" :title="$ts('rejected.title')">
          <ul class="grid gap-1">
            <li v-for="entry in rejected" :key="entry.name">
              <span class="font-medium break-all">{{ entry.name }}</span>: {{ entry.reason }}
            </li>
          </ul>
          <Button variant="tertiary" size="sm" class="mt-1 px-0" @click="rejected = []">{{ $t("rejected.dismiss") }}</Button>
        </HudAlert>

        <!-- Documents -->
        <section v-if="drafts.length" class="grid gap-4" aria-labelledby="import-documents">
          <HudSectionLabel id="import-documents" as="h2" :code="String(drafts.length).padStart(2, '0')">{{ $t("documents") }}</HudSectionLabel>
          <InformationImportCard v-for="draft in drafts" :key="draft.id" :draft="draft" :issues="issuesOf(draft)" :disabled="busy" @preview="previewId = draft.id" @remove="removeDraft(draft)" />
        </section>

        <!-- Images -->
        <section v-if="images.length" class="grid gap-3" aria-labelledby="import-images">
          <HudSectionLabel id="import-images" as="h2" :code="String(images.length).padStart(2, '0')">{{ $t("images.title") }}</HudSectionLabel>
          <ul class="grid gap-2 @2xl/main:grid-cols-2">
            <li v-for="image in images" :key="image.key" class="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 bg-card p-2">
              <img :src="image.url" alt="" class="aspect-[16/10] w-full bg-muted object-cover" />
              <div class="grid min-w-0 gap-0.5">
                <span class="truncate text-sm">{{ image.file.name }}</span>
                <span v-if="usedBy(image.key).length" class="truncate text-xs text-muted-foreground">{{ $t("images.used-in", { titles: usedBy(image.key).join(", ") }) }}</span>
                <span v-else class="flex items-center gap-1 text-xs text-warning">
                  <LucideTriangleAlert class="size-3.5 shrink-0" aria-hidden="true" />
                  {{ $t("images.unused") }}
                </span>
              </div>
              <Button variant="ghost" size="icon" class="size-8" :disabled="busy" :aria-label="$ts('images.remove', { name: image.file.name })" @click="removeImage(image)">
                <LucideX />
              </Button>
            </li>
          </ul>
        </section>

        <p v-if="!drafts.length && !images.length && !result" class="text-sm text-muted-foreground">{{ $t("empty") }}</p>

        <!-- Import -->
        <div v-if="drafts.length" class="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 border-t border-border bg-background/90 px-1 py-3 backdrop-blur">
          <p class="hud-readout mr-auto text-xs text-muted-foreground" role="status">
            {{ $t("summary", { ready: chosen.length, total: drafts.length, images: $tc("card.images", chosenImageCount) }) }}
          </p>
          <Button variant="ghost" :disabled="busy" @click="clearAll">{{ $t("clear") }}</Button>
          <Button variant="primary" :disabled="busy || !chosen.length || tooMany || quotaExceeded" @click="runImport">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            <LucideUpload v-else />
            {{ $tc("import", chosen.length) }}
          </Button>
          <p v-if="tooMany" class="w-full text-xs text-destructive" role="alert">{{ $t("too-many", { max: INFO_IMPORT_LIMITS.documents }) }}</p>
          <p v-if="quotaExceeded && quota" class="w-full text-xs text-destructive" role="alert">{{ quotaMessage(quota, chosenImageCount) }} {{ $t("quota-hint") }}</p>
        </div>
      </div>

      <!-- Writing with an AI -->
      <aside class="grid gap-4 @5xl/main:sticky @5xl/main:top-6">
        <HudPanel :label="$ts('ai.label')" :title="$ts('ai.title')" :icon="LucideSparkles">
          <div class="grid gap-4 text-sm">
            <p class="text-muted-foreground">{{ $t("ai.text") }}</p>
            <label class="flex items-start gap-2.5">
              <input v-model="includeTitles" type="checkbox" class="mt-0.5 size-4 shrink-0 accent-primary" />
              <span>
                {{ $t("ai.include-titles") }}
                <span class="block text-xs text-muted-foreground">{{ $tc("ai.include-titles-hint", linkTitles.length) }}</span>
              </span>
            </label>
            <div class="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" @click="copyPrompt">
                <LucideCopy aria-hidden="true" />
                {{ $t("ai.copy") }}
              </Button>
              <Button variant="secondary" size="sm" @click="downloadExample">
                <LucideDownload aria-hidden="true" />
                {{ $t("ai.example") }}
              </Button>
            </div>
          </div>
        </HudPanel>

        <HudPanel :label="$ts('format.label')" :title="$ts('format.title')" :icon="LucideBraces">
          <ul class="grid list-disc gap-2 pl-4 text-sm text-muted-foreground marker:text-highlight">
            <li v-for="key in FORMAT_POINTS" :key="key">{{ $t(`format.${key}`) }}</li>
          </ul>
        </HudPanel>
      </aside>
    </div>
  </PageContent>

  <!-- Paste an AI's answer -->
  <Dialog v-model:open="pasteOpen">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <HudSectionLabel>{{ $t("label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("paste.title") }}</DialogTitle>
        <DialogDescription>{{ $t("paste.description") }}</DialogDescription>
      </DialogHeader>
      <textarea v-model="pasteText" rows="14" :class="[TEXTAREA_CLASS, 'font-mono text-xs']" :aria-label="$ts('paste.title')" spellcheck="false" />
      <DialogFooter>
        <Button variant="ghost" @click="pasteOpen = false">{{ $t("common.cancel") }}</Button>
        <Button variant="primary" :disabled="!pasteText.trim()" @click="readPasted">
          <LucideFileInput aria-hidden="true" />
          {{ $t("paste.read") }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <!-- Preview -->
  <Dialog :open="!!previewDraft" @update:open="(open) => !open && (previewId = null)">
    <DialogContent class="max-h-[92vh] max-w-4xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
      <DialogHeader>
        <HudSectionLabel>{{ previewDraft && isCategory(previewDraft.category) ? $t(`info-category.${previewDraft.category}`) : $t("preview.label") }}</HudSectionLabel>
        <DialogTitle class="text-2xl">{{ previewDraft?.title || $t("card.untitled") }}</DialogTitle>
        <DialogDescription>{{ previewDraft?.summary || $t("preview.description") }}</DialogDescription>
      </DialogHeader>
      <div v-if="previewDraft" class="-mx-1 min-h-0 overflow-y-auto px-1 pb-4">
        <p v-if="!previewBlocks.length" class="py-8 text-muted-foreground">{{ $t("preview.empty") }}</p>
        <InformationImportPreviewBlocks :blocks="previewBlocks" :links="previewLinks" :images="imageUrls" />
      </div>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { LucideBraces, LucideCircleCheck, LucideCircleX, LucideClipboardPaste, LucideClock, LucideCopy, LucideDownload, LucideFileInput, LucideFileUp, LucideSparkles } from "@lucide/vue";
import { useEventListener } from "@vueuse/core";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";
import type { InfoImportContext, InfoImportDraft } from "~/utils/infoImport";

definePageMeta({ middleware: ["staff"] });

const { $api } = useNuxtApp();
const { $ts, $tc } = useI18n();
const infoApi = informationRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const ACCEPT = [...INFO_IMPORT_TEXT_EXTENSIONS, "text/markdown", "application/json", ...GALLERY_UPLOAD_TYPES].join(",");
const FORMAT_POINTS = ["json", "blocks", "markdown", "links", "images", "md-files", "several"];

type Draft = InfoImportDraft & { skip: boolean };
type ImageFile = { key: string; file: File; url: string };
type Upload = { documentId: string; blockId: string; title: string; file: File; status: "queued" | "uploading" | "done" | "error"; error?: string };

const drafts = ref<Draft[]>([]);
const images = ref<ImageFile[]>([]);
const rejected = ref<{ name: string; reason: string }[]>([]);
const busy = ref(false);
const result = ref<{ documents: InfoDocument[]; uploads: Upload[] } | null>(null);

// --- Existing documents: for links, and to warn about titles that exist already -----------------------
const { ready } = useAuth();
const { data: existing, refresh: refreshExisting } = useAsyncData(
  "info-import-existing",
  async () => {
    await ready();
    // The API's maximum, so links by title also find documents past the default page.
    return infoApi.listDocuments({ limit: 500 }, true);
  },
  { lazy: true, default: () => [] as InfoDocumentSummary[] }
);

const isCategory = (value: string): value is InfoCategory => INFO_CATEGORIES.some((entry) => entry.key === value);

/** Drafts whose fields are fine: they can be imported, and links to them resolve. */
const importable = computed(() => drafts.value.filter((draft) => !infoImportFieldIssues(draft).some((issue) => issue.level === "error")));
const chosen = computed(() => importable.value.filter((draft) => !draft.skip));
const tooMany = computed(() => chosen.value.length > INFO_IMPORT_LIMITS.documents);

const context = computed<InfoImportContext>(() => {
  const titles = new Map<string, string>();
  const existingTitles = new Set<string>();
  for (const doc of existing.value ?? []) {
    titles.set(doc.title.toLowerCase(), doc.id);
    existingTitles.add(doc.title.toLowerCase());
  }
  // Documents of this import win over existing ones with the same title: they were written together.
  for (const draft of chosen.value) titles.set(draft.title.trim().toLowerCase(), draft.id);
  const batchTitles = new Map<string, number>();
  for (const draft of drafts.value) {
    const key = draft.title.trim().toLowerCase();
    batchTitles.set(key, (batchTitles.get(key) ?? 0) + 1);
  }
  return { titles, existing: existingTitles, batchTitles, files: new Map(images.value.map((image) => [image.key, image.file])) };
});

function issuesOf(draft: Draft) {
  return infoImportIssues(draft, context.value);
}

const chosenImageCount = computed(() => chosen.value.reduce((sum, draft) => sum + infoImportImageFiles(draft.blocks).filter((file) => context.value.files.has(file)).length, 0));

// Non-admins may upload only so many images an hour: an import that needs more is refused up front,
// so it doesn't stop with half its screenshots missing.
const uploadQuota = useUploadQuota();
const quotaMessage = uploadQuota.exceededMessage;
const { data: quota, refresh: refreshQuota } = useAsyncData(
  "info-import-quota",
  async () => {
    await ready();
    return uploadQuota.load();
  },
  { lazy: true, default: () => null }
);
const quotaExceeded = computed(() => exceedsUploadQuota(quota.value, chosenImageCount.value));
// When the hour is over the count starts again: load it then, so a refused import can go ahead.
let quotaTimer: ReturnType<typeof setTimeout> | undefined;
watch(quota, (value) => {
  clearTimeout(quotaTimer);
  if (value?.resetsAt) quotaTimer = setTimeout(() => void refreshQuota(), Math.max(0, new Date(value.resetsAt).getTime() - Date.now()) + 1000);
});
onBeforeUnmount(() => clearTimeout(quotaTimer));

function usedBy(key: string) {
  return drafts.value.filter((draft) => infoImportImageFiles(draft.blocks).includes(key)).map((draft) => draft.title || draft.source);
}

// --- Adding files ---------------------------------------------------------------------------------------
const dragging = ref(false);
const picker = ref<HTMLInputElement | null>(null);

async function addFiles(files: Iterable<File>) {
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (INFO_IMPORT_TEXT_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
      try {
        addDrafts(readInfoImportFile(file.name, await file.text()));
      } catch {
        rejected.value.push({ name: file.name, reason: $ts("rejected.unreadable") });
      }
    } else if (GALLERY_UPLOAD_TYPES.includes(file.type)) {
      if (file.size > GALLERY_UPLOAD_MAX_BYTES) {
        rejected.value.push({ name: file.name, reason: $ts("rejected.too-large") });
        continue;
      }
      // A file with the same name replaces the earlier one.
      const key = fileKey(file.name);
      const previous = images.value.find((image) => image.key === key);
      if (previous) removeImage(previous);
      images.value.push({ key, file, url: URL.createObjectURL(file) });
    } else {
      rejected.value.push({ name: file.name, reason: $ts("rejected.type") });
    }
  }
}

function addDrafts(list: InfoImportDraft[]) {
  result.value = null;
  drafts.value.push(...list.map((draft) => ({ ...draft, skip: false })));
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.files) void addFiles([...input.files]);
  input.value = "";
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  if (event.dataTransfer?.files) void addFiles([...event.dataTransfer.files]);
}

function onDragLeave(event: DragEvent) {
  // Leaving for a child element is not leaving the zone.
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) dragging.value = false;
}

const pasteOpen = ref(false);
const pasteText = ref("");
function readPasted() {
  addDrafts(readInfoImportText($ts("paste.source"), pasteText.value));
  pasteText.value = "";
  pasteOpen.value = false;
}

function removeDraft(draft: Draft) {
  drafts.value = drafts.value.filter((entry) => entry !== draft);
}

function removeImage(image: ImageFile) {
  URL.revokeObjectURL(image.url);
  images.value = images.value.filter((entry) => entry !== image);
}

function clearAll() {
  drafts.value = [];
  for (const image of images.value) URL.revokeObjectURL(image.url);
  images.value = [];
  rejected.value = [];
}

onBeforeUnmount(() => {
  for (const image of images.value) URL.revokeObjectURL(image.url);
});

// --- Preview --------------------------------------------------------------------------------------------
const previewId = ref<string | null>(null);
const previewDraft = computed(() => drafts.value.find((draft) => draft.id === previewId.value) ?? null);
const previewBlocks = computed(() => (previewDraft.value ? resolveInfoImportLinks(previewDraft.value.blocks, context.value.titles).blocks : []));
const imageUrls = computed(() => Object.fromEntries(images.value.map((image) => [image.key, image.url])));
/** Link chips show the titles: of existing documents and of the documents in this import. */
const previewLinks = computed(() => {
  const links: Record<string, InfoLinkTarget> = {};
  for (const doc of existing.value ?? []) links[doc.id] = { title: doc.title, category: doc.category };
  for (const draft of chosen.value) links[draft.id] = { title: draft.title.trim(), category: draft.category as InfoCategory };
  return links;
});

// --- Importing ------------------------------------------------------------------------------------------
const uploadsDone = computed(() => result.value?.uploads.filter((upload) => upload.status === "done").length ?? 0);
const uploadsFailed = computed(() => result.value?.uploads.some((upload) => upload.status === "error") ?? false);

async function runImport() {
  if (!chosen.value.length) return;
  busy.value = true;
  // The count may have moved since the page loaded (uploads in another tab).
  await refreshQuota();
  if (quota.value && exceedsUploadQuota(quota.value, chosenImageCount.value)) {
    toast.error(`${quotaMessage(quota.value, chosenImageCount.value)} ${$ts("quota-hint")}`);
    busy.value = false;
    return;
  }
  const batch = [...chosen.value];
  let documents: InfoDocument[];
  try {
    documents = (await infoApi.importDocuments(infoImportBody(batch, context.value.titles))).documents;
  } catch (error) {
    toast.error(message(error));
    busy.value = false;
    return;
  }

  // The image blocks come back in the same reading order as in the draft: pair them with the files.
  const uploads: Upload[] = [];
  for (const draft of batch) {
    const doc = documents.find((entry) => entry.id === draft.id);
    if (!doc) continue;
    const blockIds = infoImageBlockIds(doc);
    infoImportImageFiles(draft.blocks).forEach((key, index) => {
      const file = context.value.files.get(key);
      const blockId = blockIds[index];
      if (file && blockId) uploads.push({ documentId: doc.id, blockId, title: doc.title, file, status: "queued" });
    });
  }
  result.value = { documents, uploads };
  const imported = new Set(batch.map((draft) => draft.id));
  drafts.value = drafts.value.filter((draft) => !imported.has(draft.id));
  toast.success($tc("result.toast", documents.length));

  for (const upload of result.value.uploads) {
    upload.status = "uploading";
    try {
      await infoApi.uploadBlockImage(upload.documentId, upload.blockId, upload.file);
      upload.status = "done";
    } catch (error) {
      upload.status = "error";
      upload.error = message(error);
      // The hourly limit, or uploads switched off: the remaining files would fail the same way.
      if (isApiError(error, "M5002", "M9001")) {
        for (const rest of result.value.uploads) if (rest.status === "queued") Object.assign(rest, { status: "error", error: upload.error });
        break;
      }
    }
  }

  // Images no draft needs any more are done with.
  for (const image of [...images.value]) if (!usedBy(image.key).length) removeImage(image);
  busy.value = false;
  void refreshExisting();
  void refreshQuota();
}

if (import.meta.client) {
  useEventListener(window, "beforeunload", (event: BeforeUnloadEvent) => {
    if (busy.value) event.preventDefault();
  });
}
onBeforeRouteLeave(() => !busy.value || window.confirm($ts("leave-busy")));

// --- Writing with an AI ---------------------------------------------------------------------------------
const includeTitles = ref(true);
/** Staff-only titles stay out of text that goes to an outside service. */
const linkTitles = computed(() => (existing.value ?? []).filter((doc) => doc.visibility !== "staff").map((doc) => doc.title));

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(infoImportPrompt(includeTitles.value ? linkTitles.value : []));
    toast.success($ts("ai.copied"));
  } catch {
    toast.error($ts("ai.copy-failed"));
  }
}

function downloadExample() {
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(INFO_IMPORT_EXAMPLE, null, 2)}\n`], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "guide-example.json";
  link.click();
  URL.revokeObjectURL(url);
}
</script>
