<template>
  <div class="mx-auto w-full max-w-[100em] px-4 pt-10 pb-24 sm:px-8">
    <!-- Header -->
    <header class="sticky top-0 z-20 -mx-4 mb-8 flex flex-wrap items-center gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
      <i18n-link :to="{ name: 'information-id', params: { id: documentId } }" :class="cn(buttonVariants({ variant: 'tertiary', size: 'sm' }), 'px-0')">
        <LucideArrowLeft aria-hidden="true" />
        {{ $t("to-reader") }}
      </i18n-link>
      <div class="min-w-0 flex-1">
        <p class="hud-label text-muted-foreground">{{ $t("label") }}</p>
        <h1 class="truncate font-headline text-xl font-bold tracking-tight uppercase">{{ editor.document.value?.title ?? "…" }}</h1>
      </div>
      <span :class="['flex items-center gap-1.5 text-xs', stateTone]" role="status" aria-live="polite">
        <LucideLoaderCircle v-if="editor.saveState.value === 'saving'" class="size-3.5 animate-spin" aria-hidden="true" />
        <LucideCheck v-else-if="editor.saveState.value === 'saved'" class="size-3.5" aria-hidden="true" />
        <LucideTriangleAlert v-else-if="editor.saveState.value === 'conflict'" class="size-3.5" aria-hidden="true" />
        <span v-else class="size-1.5 bg-warning" aria-hidden="true" />
        {{ $t(`state.${editor.saveState.value}`) }}
      </span>
      <InformationVisibilityBadge v-if="editor.document.value" :visibility="editor.document.value.visibility" />
      <Button variant="secondary" size="sm" :disabled="!editor.document.value" @click="settingsOpen = true">
        <LucideSettings2 aria-hidden="true" />
        {{ $t("settings") }}
      </Button>
    </header>

    <HudAlert v-if="editor.loadError.value" variant="error" :title="$ts('load-failed')">
      {{ message(editor.loadError.value) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="editor.load()">{{ $t("retry") }}</Button>
    </HudAlert>

    <div v-else-if="!editor.document.value" class="grid gap-6 @5xl/main:grid-cols-[20rem_minmax(0,1fr)]" aria-hidden="true">
      <Skeleton class="h-96 rounded-none" />
      <Skeleton class="h-96 rounded-none" />
    </div>

    <div v-else class="grid items-start gap-8 @5xl/main:grid-cols-[20rem_minmax(0,1fr)]">
      <aside class="min-w-0 @5xl/main:sticky @5xl/main:top-24 @5xl/main:max-h-[calc(100vh-7rem)] @5xl/main:overflow-y-auto">
        <InformationEditorTree
          :tree="editor.tree.value"
          :selected-id="selectedId"
          :busy="editor.busy.value"
          :disabled="false"
          @select="selectBlock"
          @create="createBlock"
          @move="(id, to) => editor.moveBlock(id, to)"
          @step="stepBlock"
          @remove="requestDelete"
        />
      </aside>

      <section class="min-w-0 max-w-4xl" :aria-label="$ts('blocks')">
        <div v-if="!editor.tree.value.roots.length" class="grid place-items-center gap-3 border border-dashed border-border py-16 text-center">
          <LucideLayers class="size-9 text-muted-foreground" aria-hidden="true" />
          <p class="max-w-sm text-sm text-muted-foreground">{{ $t("empty") }}</p>
          <div class="flex flex-wrap justify-center gap-2">
            <Button v-for="type in INFO_BLOCK_TYPES" :key="type" variant="secondary" size="sm" @click="createBlock(type, { parentId: null, index: 0 })">
              <component :is="infoBlockIcon(type)" aria-hidden="true" />
              {{ $t(`information.editor.types.${type}`) }}
            </Button>
          </div>
        </div>
        <div class="grid gap-3">
          <InformationEditorBlock
            v-for="node in editor.tree.value.order"
            :key="node.block.id"
            :ref="(component) => setBlockRef(node.block.id, component)"
            :node="node"
            :state="editor.states[node.block.id] ?? 'saved'"
            :revision="editor.revisions[node.block.id] ?? 0"
            :selected="selectedId === node.block.id"
            :doc-links="docLinks"
            @focus="selectedId = node.block.id"
            @edit="editor.edit(node.block.id, $event)"
            @upload="editor.uploadImage(node.block.id, $event)"
            @retry="editor.retry(node.block.id)"
            @keep-mine="editor.keepMine(node.block.id)"
            @load-theirs="editor.loadTheirs(node.block.id)"
          />
        </div>
      </section>
    </div>
  </div>

  <!-- Document settings -->
  <Dialog v-model:open="settingsOpen">
    <DialogContent class="max-w-xl">
      <DialogHeader>
        <HudSectionLabel>{{ $t("label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("settings-title") }}</DialogTitle>
        <DialogDescription>{{ $t("settings-description") }}</DialogDescription>
      </DialogHeader>
      <InformationDocumentForm v-if="editor.document.value" :document="editor.document.value" @cancel="settingsOpen = false" @saved="onSettingsSaved" />
      <div v-if="isAdmin && editor.document.value" class="mt-2 grid gap-2 border-t border-border pt-4">
        <p class="hud-label text-destructive">{{ $t("danger-zone") }}</p>
        <p class="text-sm text-muted-foreground">
          {{ editor.document.value.backlinks.length ? $t("delete-linked", { count: editor.document.value.backlinks.length }) : $t("delete-hint") }}
        </p>
        <div>
          <Button variant="destructive" size="sm" @click="requestDeleteDocument">
            <LucideTrash2 aria-hidden="true" />
            {{ $t("delete-document") }}
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>

  <AdminConfirmDialog v-model="confirm" />
</template>

<script lang="ts" setup>
import type { ComponentPublicInstance } from "vue";
import { LucideCheck, LucideLayers, LucideSettings2, LucideTriangleAlert } from "@lucide/vue";
import { toast } from "vue-sonner";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";
import type { InfoMoveStep, InfoPlacement } from "~/utils/infoTree";
import type { DocLinkOptions } from "~/components/Information/editor/docLink";
import { INFO_BLOCK_TYPES, infoBlockIcon } from "~/components/Information/editor/blocks";

definePageMeta({ middleware: ["staff"] });

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const route = useRoute();
const infoApi = informationRepository($api);
const { isAdmin } = useAuth();
const { message } = useApiError();
const { run } = useFreshAction();

const documentId = computed(() => String(route.params.id));
const editor = useInfoEditor(documentId);

useHead({ title: () => `${$ts("title")}: ${editor.document.value?.title ?? ""} | Ruehrstaat Squadron` });

onMounted(() => editor.load());

const stateTone = computed(() => ({ saved: "text-muted-foreground", saving: "text-muted-foreground", unsaved: "text-warning", conflict: "text-destructive" })[editor.saveState.value]);

// --- Document links ([ in a text block) -----------------------------------------------------------
const docLinks: DocLinkOptions = {
  resolve: (id) => editor.links[id],
  search: async (query) => {
    try {
      const results = await infoApi.listDocuments({ q: query.trim() || undefined, titleOnly: true, limit: 8 }, true);
      return results.filter((doc) => doc.id !== documentId.value).map((doc) => ({ id: doc.id, title: doc.title, category: doc.category }));
    } catch {
      return [];
    }
  },
  onPick: (option) => {
    editor.links[option.id] = { title: option.title, category: option.category };
  },
};

// --- Selection and focus --------------------------------------------------------------------------
const selectedId = ref<string | null>(null);
const blockRefs = new Map<string, { focus: () => void }>();
function setBlockRef(id: string, component: Element | ComponentPublicInstance | null) {
  if (component) blockRefs.set(id, component as unknown as { focus: () => void });
  else blockRefs.delete(id);
}

function selectBlock(id: string, focus = false) {
  selectedId.value = id;
  nextTick(() => {
    document.getElementById(`edit-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (focus) setTimeout(() => blockRefs.get(id)?.focus(), 300);
  });
}

// --- Structure ------------------------------------------------------------------------------------
async function createBlock(type: InfoBlockType, at: InfoPlacement) {
  const id = await editor.createBlock(type, at);
  if (id) selectBlock(id, true);
}

function stepBlock(id: string, step: InfoMoveStep) {
  const to = placementForStep(editor.tree.value, id, step);
  if (to) void editor.moveBlock(id, to);
}

const confirm = ref<ConfirmRequest | null>(null);

function requestDelete(id: string) {
  const node = editor.tree.value.byId.get(id);
  if (!node) return;
  const nested = countNested(node);
  confirm.value = {
    title: $ts("delete-block-title"),
    description: nested ? $ts("delete-block-nested", { count: nested }) : $ts("delete-block-description"),
    confirmLabel: $ts("delete"),
    destructive: true,
    action: async () => {
      const done = await editor.deleteBlock(id);
      if (done && selectedId.value === id) selectedId.value = null;
      return true;
    },
  };
}

function countNested(node: { children: { children: unknown[] }[] }): number {
  return node.children.reduce((sum, child) => sum + 1 + countNested(child as typeof node), 0);
}

// --- Settings and deleting the document -----------------------------------------------------------
const settingsOpen = ref(false);

function onSettingsSaved(saved: InfoDocument) {
  editor.setMeta(saved);
  settingsOpen.value = false;
  toast.success($ts("settings-saved"));
}

function requestDeleteDocument() {
  const doc = editor.document.value;
  if (!doc) return;
  settingsOpen.value = false;
  confirm.value = {
    title: $ts("delete-document-title", { title: doc.title }),
    description: doc.backlinks.length ? $ts("delete-linked", { count: doc.backlinks.length }) : $ts("delete-hint"),
    confirmLabel: $ts("delete-document"),
    destructive: true,
    action: async () => {
      // DELETE answers 204 (undefined), which `run` also returns when re-authentication is cancelled.
      const deleted = await run(async () => {
        await infoApi.deleteDocument(doc.id);
        return true;
      });
      if (!deleted) return false;
      leaving = true;
      toast.success($ts("deleted", { title: doc.title }));
      await navigateTo($localeRoute({ name: "information" }));
      return true;
    },
  };
}

// --- Leaving with unsaved changes -----------------------------------------------------------------
let leaving = false;
onBeforeRouteLeave(async () => {
  if (leaving || !editor.hasUnsaved.value) return true;
  await editor.saveAll();
  if (!editor.hasUnsaved.value) return true;
  return window.confirm($ts("leave-unsaved"));
});
</script>
