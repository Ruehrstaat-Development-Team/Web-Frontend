import type { Component } from "vue";
import { LucideBookOpen, LucideImage, LucideText } from "@lucide/vue";

export const INFO_BLOCK_TYPES: InfoBlockType[] = ["chapter", "text", "image"];

export function infoBlockIcon(type: InfoBlockType): Component {
  return type === "chapter" ? LucideBookOpen : type === "image" ? LucideImage : LucideText;
}
