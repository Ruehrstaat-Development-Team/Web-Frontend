import type { ComputedRef, InjectionKey, Ref } from "vue";
import type { InfoMoveStep, InfoTree } from "~/utils/infoTree";

/** Shared by the structure outline's rows. */
export type EditorTreeContext = {
  tree: ComputedRef<InfoTree>;
  selectedId: Ref<string | null>;
  disabled: Ref<boolean>;
  select: (id: string) => void;
  step: (id: string, step: InfoMoveStep) => void;
  remove: (id: string) => void;
};

export const editorTreeKey: InjectionKey<EditorTreeContext> = Symbol("editor-tree");
