/**
 * The block tree of an information document. Mirrors the API's rules (services/info/tree.go) for instant
 * feedback while dragging; the API checks every change again.
 */

/** Chapters (1), sections (1.1) and subsections (1.1.1). */
export const MAX_CHAPTER_DEPTH = 3;

export type InfoTreeNode = {
  block: InfoBlock;
  children: InfoTreeNode[];
  /** Nesting level, 0 at the top. */
  depth: number;
  /** "1.2" for chapters, "" for text and images. */
  number: string;
};

export type InfoTree = {
  roots: InfoTreeNode[];
  byId: Map<string, InfoTreeNode>;
  /** Every node, top to bottom as the document reads. */
  order: InfoTreeNode[];
};

export function buildInfoTree(blocks: InfoBlock[]): InfoTree {
  const byParent = new Map<string | null, InfoBlock[]>();
  for (const block of blocks) {
    const list = byParent.get(block.parentId) ?? [];
    list.push(block);
    byParent.set(block.parentId, list);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));

  const byId = new Map<string, InfoTreeNode>();
  const order: InfoTreeNode[] = [];
  const build = (parentId: string | null, depth: number, prefix: string): InfoTreeNode[] => {
    let chapter = 0;
    return (byParent.get(parentId) ?? []).map((block) => {
      const number = block.type === "chapter" ? `${prefix}${++chapter}` : "";
      const node: InfoTreeNode = { block, children: [], depth, number };
      byId.set(block.id, node);
      order.push(node);
      node.children = build(block.id, depth + 1, number ? `${number}.` : prefix);
      return node;
    });
  };
  return { roots: build(null, 0, ""), byId, order };
}

/** Chapters from the top down to and including `parentId` (null: 0). */
function chapterDepth(tree: InfoTree, parentId: string | null): number {
  let depth = 0;
  for (let id = parentId; id; id = tree.byId.get(id)?.block.parentId ?? null) depth++;
  return depth;
}

/** How many chapter levels a chapter brings along, itself included. */
function chapterHeight(node: InfoTreeNode): number {
  return 1 + Math.max(0, ...node.children.filter((child) => child.block.type === "chapter").map(chapterHeight));
}

/** Whether `parentId` is `id` or nested in it. */
export function isWithin(tree: InfoTree, parentId: string | null, id: string): boolean {
  for (let cur = parentId; cur; cur = tree.byId.get(cur)?.block.parentId ?? null) if (cur === id) return true;
  return false;
}

/** Whether a block of `type` (the existing block `movingId`, or a new one) may go under `parentId` (null: top level). */
export function canPlace(tree: InfoTree, type: InfoBlockType, movingId: string | null, parentId: string | null): boolean {
  if (parentId) {
    const parent = tree.byId.get(parentId);
    if (!parent || parent.block.type !== "chapter") return false;
    if (movingId && isWithin(tree, parentId, movingId)) return false;
  }
  if (type !== "chapter") return true;
  const moving = movingId ? tree.byId.get(movingId) : undefined;
  return chapterDepth(tree, parentId) + (moving ? chapterHeight(moving) : 1) <= MAX_CHAPTER_DEPTH;
}

/** Children of `parentId` (null: top level). */
export function childrenOf(tree: InfoTree, parentId: string | null): InfoTreeNode[] {
  return parentId ? (tree.byId.get(parentId)?.children ?? []) : tree.roots;
}

/** Where a block goes: under `parentId` (null: top level), at `index` among the siblings without the moved block. */
export type InfoPlacement = { parentId: string | null; index: number };

/**
 * The API index for dropping `movingId` into the gap before sibling `gapIndex` of `parentId` (gaps counted
 * with the moving block still in place). null when the drop would not move it.
 */
export function placementForGap(tree: InfoTree, movingId: string | null, parentId: string | null, gapIndex: number): InfoPlacement | null {
  const moving = movingId ? tree.byId.get(movingId) : undefined;
  if (!moving || moving.block.parentId !== parentId) return { parentId, index: gapIndex };
  const current = childrenOf(tree, parentId).indexOf(moving);
  if (gapIndex === current || gapIndex === current + 1) return null;
  return { parentId, index: gapIndex > current ? gapIndex - 1 : gapIndex };
}

/** The blocks after moving `id` to `to`, with positions rewritten like the API does. For instant feedback. */
export function moveBlockLocally(blocks: InfoBlock[], id: string, to: InfoPlacement): InfoBlock[] {
  const moving = blocks.find((block) => block.id === id);
  if (!moving) return blocks;
  const siblings = (parentId: string | null) => blocks.filter((block) => block.parentId === parentId && block.id !== id).sort((a, b) => a.position - b.position);
  const positions = new Map<string, { parentId: string | null; position: number }>();
  siblings(moving.parentId).forEach((block, position) => positions.set(block.id, { parentId: block.parentId, position }));
  const target = siblings(to.parentId);
  target.splice(Math.min(to.index, target.length), 0, moving);
  target.forEach((block, position) => positions.set(block.id, { parentId: to.parentId, position }));
  return blocks.map((block) => {
    const next = positions.get(block.id);
    return next ? { ...block, ...next } : block;
  });
}

export type InfoMoveStep = "up" | "down" | "indent" | "outdent";

/** Where the ⋯ menu's move steps take a block; null when the step is not possible. Keyboard alternative to dragging. */
export function placementForStep(tree: InfoTree, id: string, step: InfoMoveStep): InfoPlacement | null {
  const node = tree.byId.get(id);
  if (!node) return null;
  const parentId = node.block.parentId;
  const siblings = childrenOf(tree, parentId);
  const index = siblings.indexOf(node);
  let to: InfoPlacement | null = null;
  if (step === "up" && index > 0) to = { parentId, index: index - 1 };
  if (step === "down" && index < siblings.length - 1) to = { parentId, index: index + 1 };
  if (step === "indent") {
    const previous = siblings[index - 1];
    if (previous?.block.type === "chapter") to = { parentId: previous.block.id, index: previous.children.length };
  }
  if (step === "outdent" && parentId) {
    const parent = tree.byId.get(parentId);
    if (parent) to = { parentId: parent.block.parentId, index: childrenOf(tree, parent.block.parentId).indexOf(parent) + 1 };
  }
  return to && canPlace(tree, node.block.type, id, to.parentId) ? to : null;
}
