import { h, render as renderVNode, type ComputedRef, type InjectionKey, type Ref } from "vue";
import type { ElementEventPayloadMap } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { pointerOutsideOfPreview } from "@atlaskit/pragmatic-drag-and-drop/element/pointer-outside-of-preview";
import { setCustomNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview";
import type { InfoPlacement, InfoTree } from "~/utils/infoTree";
import { infoBlockIcon } from "./blocks";

/** What is being dragged into the document: a palette item (new block) or an existing block. */
export type TreeDragSource = { kind: "info-new"; type: InfoBlockType } | { kind: "info-block"; id: string; type: InfoBlockType };

export type BlockEdge = "top" | "bottom";

/**
 * Where it can be dropped in the document: the top or bottom edge of a block, the end of a chapter whose last
 * child is a chapter (the only place no block edge reaches), or the end of the document.
 */
export type TreeDropTarget = { kind: "info-edge"; id: string; edge: BlockEdge } | { kind: "info-gap"; parentId: string; index: number } | { kind: "info-end" };

export function isTreeDragSource(data: Record<string | symbol, unknown>): data is TreeDragSource & Record<string, unknown> {
  return data.kind === "info-new" || data.kind === "info-block";
}

/** The edge of `element` the pointer is closer to. */
export function closestEdge(element: Element, clientY: number): BlockEdge {
  const rect = element.getBoundingClientRect();
  return clientY < rect.top + rect.height / 2 ? "top" : "bottom";
}

/**
 * The placement a drop means, or null when it is not allowed (tree rules) or would not move anything.
 * A block's top edge puts the dragged block before it. Its bottom edge puts it after it; under a chapter's
 * heading that is inside the chapter, as its first child, because that is what follows the heading.
 */
export function resolveDrop(tree: InfoTree, source: TreeDragSource, target: TreeDropTarget): InfoPlacement | null {
  const movingId = source.kind === "info-block" ? source.id : null;
  let placement: InfoPlacement | null;
  if (target.kind === "info-gap") {
    placement = placementForGap(tree, movingId, target.parentId, target.index);
  } else if (target.kind === "info-end") {
    placement = placementForGap(tree, movingId, null, tree.roots.length);
  } else {
    const node = tree.byId.get(target.id);
    if (!node) return null;
    const parentId = node.block.parentId;
    const index = childrenOf(tree, parentId).indexOf(node);
    if (target.edge === "top") placement = placementForGap(tree, movingId, parentId, index);
    else if (node.block.type === "chapter") placement = placementForGap(tree, movingId, node.block.id, 0);
    else placement = placementForGap(tree, movingId, parentId, index + 1);
  }
  if (!placement) return null;
  return canPlace(tree, source.type, movingId, placement.parentId) ? placement : null;
}

/** A compact chip as the drag image, so a long text block doesn't drag a screenshot of itself. */
export function setBlockDragPreview(nativeSetDragImage: ElementEventPayloadMap["onGenerateDragPreview"]["nativeSetDragImage"], type: InfoBlockType, label: string) {
  setCustomNativeDragPreview({
    nativeSetDragImage,
    getOffset: pointerOutsideOfPreview({ x: "12px", y: "8px" }),
    render: ({ container }) => {
      renderVNode(
        h("div", { class: "flex max-w-64 items-center gap-2 border border-primary/60 bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md" }, [
          h(infoBlockIcon(type), { class: "size-4 shrink-0 text-highlight", "aria-hidden": "true" }),
          h("span", { class: "truncate" }, label),
        ]),
        container
      );
      return () => renderVNode(null, container);
    },
  });
}

/** Shared by the document's blocks and drop gaps. */
export type EditorDndContext = {
  tree: ComputedRef<InfoTree>;
  /** What is being dragged right now, to show only the targets that take it. */
  dragging: Ref<TreeDragSource | null>;
  disabled: ComputedRef<boolean>;
};

export const editorDndKey: InjectionKey<EditorDndContext> = Symbol("editor-dnd");
