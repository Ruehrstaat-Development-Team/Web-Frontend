import type { ComputedRef, InjectionKey, Ref } from "vue";
import type { InfoMoveStep, InfoTree } from "~/utils/infoTree";
import type { TreeDragSource } from "./dnd";

/** Shared by the editor tree's rows and drop gaps. */
export type EditorTreeContext = {
  tree: ComputedRef<InfoTree>;
  /** What is being dragged right now, to grey out targets that won't take it. */
  dragging: Ref<TreeDragSource | null>;
  selectedId: Ref<string | null>;
  disabled: Ref<boolean>;
  select: (id: string) => void;
  step: (id: string, step: InfoMoveStep) => void;
  remove: (id: string) => void;
};

export const editorTreeKey: InjectionKey<EditorTreeContext> = Symbol("editor-tree");
