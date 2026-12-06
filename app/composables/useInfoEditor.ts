import { useEventListener } from "@vueuse/core";
import { toast } from "vue-sonner";
import type { InfoPlacement } from "~/utils/infoTree";

export type BlockSaveState = "saved" | "unsaved" | "saving" | "conflict" | "error";
export type EditorSaveState = "saved" | "unsaved" | "saving" | "conflict";

/** The one field of a block an edit changes, as sent to the API. */
export type BlockEdit = { heading: string } | { content: TipTapDoc } | { caption: string };

const SAVE_DELAY_MS = 800;

/**
 * State of the information document editor: the document, per-block autosave with optimistic locking,
 * and structural changes (create, move, delete) that the API answers with the new tree.
 */
export function useInfoEditor(documentId: Ref<string>) {
  const { $api } = useNuxtApp();
  const infoApi = informationRepository($api);
  const { message } = useApiError();

  const document = ref<InfoDocument | null>(null);
  const loadError = ref<unknown>(null);
  const tree = computed(() => buildInfoTree(document.value?.blocks ?? []));
  /** Titles of linked documents; grows when a link is inserted, so new links show their title at once. */
  const links = reactive<Record<string, InfoLinkTarget>>({});

  const states = reactive<Record<string, BlockSaveState>>({});
  /** Unsaved edits per block; the newest wins. */
  const drafts = new Map<string, BlockEdit>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const inFlight = new Map<string, Promise<void>>();
  /** Bumped when a block's content is replaced from the server, so its editor reloads. */
  const revisions = reactive<Record<string, number>>({});
  /** Structural changes in progress; blocks the tree while the API answers. */
  const busy = ref(false);

  const saveState = computed<EditorSaveState>(() => {
    const values = Object.values(states);
    if (values.includes("conflict") || values.includes("error")) return "conflict";
    if (values.includes("saving")) return "saving";
    if (values.includes("unsaved")) return "unsaved";
    return "saved";
  });
  const hasUnsaved = computed(() => Object.values(states).some((state) => state !== "saved"));

  function block(id: string) {
    return document.value?.blocks.find((candidate) => candidate.id === id);
  }

  function replaceBlock(next: InfoBlock) {
    if (!document.value) return;
    document.value = { ...document.value, blocks: document.value.blocks.map((candidate) => (candidate.id === next.id ? next : candidate)) };
  }

  function applyEdit(target: InfoBlock, edit: BlockEdit): InfoBlock {
    return { ...target, ...edit };
  }

  /** Takes a document from the API, keeping unsaved local edits on top. */
  function applyDocument(next: InfoDocument) {
    for (const [id, target] of Object.entries(next.links)) links[id] = target;
    next.blocks = next.blocks.map((candidate) => {
      const draft = drafts.get(candidate.id);
      return draft ? applyEdit(candidate, draft) : candidate;
    });
    document.value = next;
    const ids = new Set(next.blocks.map((candidate) => candidate.id));
    for (const id of Object.keys(states)) if (!ids.has(id)) forget(id);
  }

  function forget(id: string) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    drafts.delete(id);
    delete states[id];
  }

  async function load() {
    loadError.value = null;
    try {
      applyDocument(await infoApi.getDocument(documentId.value, true));
    } catch (error) {
      loadError.value = error;
    }
  }

  // --- Autosave ----------------------------------------------------------------------------------

  /** Records an edit and saves it after a pause in typing. */
  function edit(id: string, change: BlockEdit) {
    const target = block(id);
    if (!target) return;
    drafts.set(id, change);
    replaceBlock(applyEdit(target, change));
    if (states[id] !== "conflict") states[id] = "unsaved";
    clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => void save(id), SAVE_DELAY_MS)
    );
  }

  async function save(id: string): Promise<void> {
    clearTimeout(timers.get(id));
    timers.delete(id);
    const running = inFlight.get(id);
    if (running) {
      await running;
      if (drafts.has(id)) return save(id);
      return;
    }
    const draft = drafts.get(id);
    const target = block(id);
    if (!draft || !target || states[id] === "conflict") return;

    const request = (async () => {
      states[id] = "saving";
      drafts.delete(id);
      try {
        const saved = await infoApi.updateBlock(documentId.value, id, { version: target.version, ...draft });
        // Typing went on while saving: keep the newer local text, but take the new version.
        const newer = drafts.get(id);
        replaceBlock(newer ? applyEdit({ ...saved }, newer) : saved);
        states[id] = newer ? "unsaved" : "saved";
      } catch (error) {
        if (!drafts.has(id)) drafts.set(id, draft);
        if (isApiError(error, "I3001")) {
          states[id] = "conflict";
        } else if (isApiError(error, "I2002")) {
          toast.error(message(error));
          forget(id);
          await load();
        } else {
          states[id] = "error";
          toast.error(message(error));
        }
      }
    })();
    inFlight.set(id, request);
    try {
      await request;
    } finally {
      inFlight.delete(id);
    }
  }

  /** Saves every pending edit now, e.g. before leaving the page. */
  async function saveAll() {
    await Promise.all([...new Set([...drafts.keys(), ...inFlight.keys()])].map((id) => save(id)));
  }

  /** Retries a block whose save failed (not a conflict). */
  function retry(id: string) {
    if (states[id] === "error") {
      states[id] = "unsaved";
      void save(id);
    }
  }

  /** Conflict: overwrite the other person's change with ours, based on their version. */
  async function keepMine(id: string) {
    const current = await infoApi.getDocument(documentId.value, true);
    const theirs = current.blocks.find((candidate) => candidate.id === id);
    const target = block(id);
    if (!theirs || !target) return load();
    replaceBlock({ ...target, version: theirs.version });
    states[id] = "unsaved";
    await save(id);
  }

  /** Conflict: drop our edit and show the saved block. */
  async function loadTheirs(id: string) {
    drafts.delete(id);
    delete states[id];
    await load();
    revisions[id] = (revisions[id] ?? 0) + 1;
  }

  // --- Structure ---------------------------------------------------------------------------------

  async function structural<T>(action: () => Promise<T>, revert?: InfoBlock[]): Promise<T | undefined> {
    busy.value = true;
    try {
      return await action();
    } catch (error) {
      if (revert && document.value) document.value = { ...document.value, blocks: revert };
      toast.error(message(error));
      // The tree may have changed under us; show the API's.
      if (isApiError(error, "I2002", "I1006", "I1007")) await load();
      return undefined;
    } finally {
      busy.value = false;
    }
  }

  async function createBlock(type: InfoBlockType, at: InfoPlacement): Promise<string | undefined> {
    const result = await structural(() => infoApi.createBlock(documentId.value, { type, parentId: at.parentId, index: at.index }));
    if (!result) return undefined;
    applyDocument(result.document);
    return result.blockId;
  }

  async function moveBlock(id: string, to: InfoPlacement) {
    const current = document.value;
    if (!current) return;
    const before = current.blocks;
    document.value = { ...current, blocks: moveBlockLocally(before, id, to) };
    const next = await structural(() => infoApi.moveBlock(documentId.value, id, to), before);
    if (next) applyDocument(next);
  }

  async function deleteBlock(id: string) {
    const next = await structural(() => infoApi.deleteBlock(documentId.value, id));
    if (!next) return false;
    applyDocument(next);
    return true;
  }

  async function uploadImage(id: string, file: File) {
    states[id] = "saving";
    try {
      const saved = await infoApi.uploadBlockImage(documentId.value, id, file);
      const draft = drafts.get(id);
      replaceBlock(draft ? applyEdit(saved, draft) : saved);
      states[id] = draft ? "unsaved" : "saved";
      if (draft) void save(id);
    } catch (error) {
      states[id] = drafts.has(id) ? "unsaved" : "saved";
      toast.error(message(error));
    }
  }

  function setMeta(next: InfoDocument) {
    applyDocument({ ...next, blocks: next.blocks ?? document.value?.blocks ?? [] });
  }

  if (import.meta.client) {
    useEventListener(window, "beforeunload", (event: BeforeUnloadEvent) => {
      if (!hasUnsaved.value) return;
      void saveAll();
      event.preventDefault();
    });
  }

  return {
    document,
    loadError,
    tree,
    links,
    states,
    revisions,
    busy,
    saveState,
    hasUnsaved,
    load,
    edit,
    save,
    saveAll,
    retry,
    keepMine,
    loadTheirs,
    createBlock,
    moveBlock,
    deleteBlock,
    uploadImage,
    setMeta,
  };
}

export type InfoEditor = ReturnType<typeof useInfoEditor>;
