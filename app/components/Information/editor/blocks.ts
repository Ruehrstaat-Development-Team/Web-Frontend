import type { Component } from "vue";
import { LucideBookOpen, LucideImage, LucideText } from "@lucide/vue";

export const INFO_BLOCK_TYPES: InfoBlockType[] = ["chapter", "text", "image"];

export function infoBlockIcon(type: InfoBlockType): Component {
  return type === "chapter" ? LucideBookOpen : type === "image" ? LucideImage : LucideText;
}

/** A short name for a block in the outline and on the drag chip: heading, caption or the start of its text. */
export function infoBlockLabel(block: InfoBlock): string {
  if (block.type === "chapter") return block.heading;
  if (block.type === "image") return block.caption;
  return textPreview(block.content);
}
