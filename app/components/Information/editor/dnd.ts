import type { InfoPlacement, InfoTree } from "~/utils/infoTree";

/** What is being dragged in the editor tree: a palette item (new block) or an existing block. */
export type TreeDragSource = { kind: "info-new"; type: InfoBlockType } | { kind: "info-block"; id: string; type: InfoBlockType };

/** Where it can be dropped: a gap between rows, onto a row, or the end of the document. */
export type TreeDropTarget = { kind: "info-gap"; parentId: string | null; index: number } | { kind: "info-row"; id: string } | { kind: "info-end" };

export function isTreeDragSource(data: Record<string | symbol, unknown>): data is TreeDragSource & Record<string, unknown> {
  return data.kind === "info-new" || data.kind === "info-block";
}

/**
 * The placement a drop means, or null when it is not allowed (tree rules) or would not move anything.
 * Dropping on a chapter nests the block at its end; on a text or image row it goes right after it.
 */
export function resolveDrop(tree: InfoTree, source: TreeDragSource, target: TreeDropTarget): InfoPlacement | null {
  const movingId = source.kind === "info-block" ? source.id : null;
  let placement: InfoPlacement | null;
  if (target.kind === "info-gap") {
    placement = placementForGap(tree, movingId, target.parentId, target.index);
  } else if (target.kind === "info-end") {
    placement = placementForGap(tree, movingId, null, tree.roots.length);
  } else {
    if (target.id === movingId) return null;
    const row = tree.byId.get(target.id);
    if (!row) return null;
    if (row.block.type === "chapter") {
      placement = placementForGap(tree, movingId, row.block.id, row.children.length);
    } else {
      const siblings = childrenOf(tree, row.block.parentId);
      placement = placementForGap(tree, movingId, row.block.parentId, siblings.indexOf(row) + 1);
    }
  }
  if (!placement) return null;
  return canPlace(tree, source.type, movingId, placement.parentId) ? placement : null;
}
