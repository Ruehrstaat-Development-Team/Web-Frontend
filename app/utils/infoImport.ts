/**
 * Importing information documents from files written elsewhere, for example by an AI: JSON files in the
 * format below, or Markdown files with a front matter. Images come along as separate files and are
 * matched by name. Everything is checked here against the API's rules (services/info) before anything is
 * sent, so the API should never refuse an import that shows no errors.
 *
 * JSON: one document, an array of documents, or `{ "documents": [...] }`. A document:
 *   { "title", "summary", "category", "visibility", "blocks": [...] }   or "markdown" instead of "blocks"
 * Blocks:
 *   { "type": "chapter", "heading": "…", "blocks": [...] }
 *   { "type": "text", "markdown": "…" }   (or "content": TipTap JSON)
 *   { "type": "image", "file": "name.png", "caption": "…" }
 * Markdown headings become chapters, a paragraph that is only an image becomes an image block, and
 * [[Title]] links to the document with that title.
 */
import { Marked, type Token, type Tokens } from "marked";
import { INFO_CATEGORIES, INFO_VISIBILITIES } from "./information";
import { MAX_CHAPTER_DEPTH, buildInfoTree } from "./infoTree";

export const INFO_IMPORT_LIMITS = {
  title: 120,
  summary: 300,
  heading: 120,
  caption: 300,
  contentBytes: 256 << 10,
  documents: 50,
  blocks: 2000,
} as const;

export const INFO_IMPORT_TEXT_EXTENSIONS = [".json", ".md", ".markdown"];

type PmMark = { type: string; attrs?: Record<string, unknown> };
type PmNode = { type: string; attrs?: Record<string, unknown>; content?: PmNode[]; marks?: PmMark[]; text?: string };

/** `code` is a key under `issue.` in the import page's locale. */
export type InfoImportIssue = { level: "error" | "warning"; code: string; params?: Record<string, string | number> };

export type InfoImportBlock =
  | { type: "chapter"; heading: string; blocks: InfoImportBlock[] }
  /** docLink nodes carry `attrs.title` until the links are resolved. */
  | { type: "text"; content: TipTapDoc }
  | { type: "image"; file: string; caption: string };

export type InfoImportDraft = {
  /** Also the new document's ID, so documents of one import can link to each other. */
  id: string;
  /** The file name, with "(2/3)" when the file holds several documents. */
  source: string;
  title: string;
  summary: string;
  category: string;
  visibility: string;
  blocks: InfoImportBlock[];
  /** Found while reading the file. The checks of the fields that can be changed on the page run live. */
  issues: InfoImportIssue[];
};

// --- Reading files ---------------------------------------------------------------------------------------

/** Reads one JSON or Markdown file into one or more drafts. */
export function readInfoImportFile(name: string, text: string): InfoImportDraft[] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json")) return readJsonFile(name, text);
  return [readMarkdownFile(name, text)];
}

/**
 * Reads text pasted from an AI chat: JSON or Markdown, also inside a code block with text around it.
 * `name` stands in for the file name.
 */
export function readInfoImportText(name: string, text: string): InfoImportDraft[] {
  const fenced = /^(`{3,}|~{3,})[ \t]*([\w-]*)[^\n]*\n([\s\S]*?)\n\1[ \t]*$/m.exec(text);
  const lang = fenced?.[2]?.toLowerCase() ?? "";
  // Only a block that holds the document: a code block inside a Markdown article stays part of it.
  const unwrap = !!fenced && (["json", "md", "markdown"].includes(lang) || /^\s*[[{]/.test(fenced[3]!));
  const body = (unwrap ? fenced![3]! : text).trim();
  const json = /^[[{]/.test(body) || (unwrap && lang === "json");
  return json ? readJsonFile(`${name}.json`, body).map((draft) => ({ ...draft, source: draft.source.replace(`${name}.json`, name) })) : [readMarkdownFile(name, body)];
}

function newDraft(source: string): InfoImportDraft {
  return { id: crypto.randomUUID(), source, title: "", summary: "", category: "", visibility: "members", blocks: [], issues: [] };
}

function baseName(name: string) {
  return name.replace(/\.[^.]+$/, "");
}

function readJsonFile(name: string, text: string): InfoImportDraft[] {
  let value: unknown;
  try {
    value = JSON.parse(text.replace(/^﻿/, ""));
  } catch (error) {
    const draft = newDraft(name);
    draft.title = baseName(name);
    draft.issues.push({ level: "error", code: "invalid-json", params: { detail: error instanceof Error ? error.message : String(error) } });
    return [draft];
  }
  const list = Array.isArray(value) ? value : isObject(value) && Array.isArray(value.documents) ? value.documents : [value];
  return list.map((entry, index) => readJsonDocument(entry, list.length > 1 ? `${name} (${index + 1}/${list.length})` : name, name));
}

const META_FIELDS = ["title", "summary", "category", "visibility"];
const DOCUMENT_FIELDS = [...META_FIELDS, "blocks", "markdown"];

function readJsonDocument(value: unknown, source: string, fileName: string): InfoImportDraft {
  const draft = newDraft(source);
  const issues = draft.issues;
  if (!isObject(value)) {
    draft.title = baseName(fileName);
    issues.push({ level: "error", code: "not-a-document" });
    return draft;
  }
  for (const key of Object.keys(value)) if (!DOCUMENT_FIELDS.includes(key)) issues.push({ level: "warning", code: "unknown-field", params: { field: key, where: "–" } });

  readMeta(draft, value, fileName);
  if (Array.isArray(value.blocks)) {
    draft.blocks = readJsonBlocks(value.blocks, 0, [], issues);
  } else if (typeof value.markdown === "string") {
    draft.blocks = markdownToBlocks(value.markdown, 0, [], issues, { title: draft.title }).blocks;
  } else if (value.blocks !== undefined) {
    issues.push({ level: "error", code: "blocks-not-a-list" });
  }
  checkBlocks(draft);
  return draft;
}

function readMeta(draft: InfoImportDraft, value: Record<string, unknown>, fileName: string) {
  const text = (key: string) => (typeof value[key] === "string" ? (value[key] as string).trim() : "");
  draft.title = text("title");
  if (!draft.title) {
    draft.title = baseName(fileName);
    draft.issues.push({ level: "warning", code: "title-from-file" });
  }
  draft.summary = text("summary");
  draft.category = text("category");
  draft.visibility = text("visibility") || "members";
}

const BLOCK_FIELDS: Record<string, string[]> = {
  chapter: ["type", "heading", "blocks"],
  text: ["type", "markdown", "content"],
  image: ["type", "file", "caption"],
};

function readJsonBlocks(values: unknown[], depth: number, where: string[], issues: InfoImportIssue[]): InfoImportBlock[] {
  const out: InfoImportBlock[] = [];
  const at = () => where.join(" › ") || "–";
  for (const value of values) {
    if (!isObject(value)) {
      issues.push({ level: "error", code: "block-invalid", params: { where: at() } });
      continue;
    }
    const known = BLOCK_FIELDS[String(value.type)] ?? Object.keys(value);
    for (const key of Object.keys(value)) if (!known.includes(key)) issues.push({ level: "warning", code: "unknown-field", params: { field: key, where: at() } });

    if (value.type === "chapter") {
      const heading = typeof value.heading === "string" ? value.heading.trim() : "";
      if (depth + 1 > MAX_CHAPTER_DEPTH) {
        issues.push({ level: "error", code: "chapter-too-deep", params: { heading, where: at() } });
        continue;
      }
      const blocks = Array.isArray(value.blocks) ? readJsonBlocks(value.blocks, depth + 1, [...where, heading || "…"], issues) : [];
      out.push({ type: "chapter", heading, blocks });
    } else if (value.type === "text") {
      if (typeof value.markdown === "string") {
        out.push(...markdownToBlocks(value.markdown, depth, where, issues, {}).blocks);
      } else if (value.content !== undefined) {
        if (isTipTapDoc(value.content)) out.push({ type: "text", content: value.content });
        else issues.push({ level: "error", code: "content-invalid", params: { where: at() } });
      } else {
        issues.push({ level: "warning", code: "text-empty", params: { where: at() } });
      }
    } else if (value.type === "image") {
      out.push({ type: "image", file: typeof value.file === "string" ? fileKey(value.file) : "", caption: typeof value.caption === "string" ? value.caption.trim() : "" });
    } else {
      issues.push({ level: "error", code: "block-type-invalid", params: { type: String(value.type ?? "–"), where: at() } });
    }
  }
  return out;
}

/** A Markdown file: an optional front matter (title, summary, category, visibility) and the text. */
function readMarkdownFile(name: string, text: string): InfoImportDraft {
  const draft = newDraft(name);
  let body = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const front = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(body);
  const meta: Record<string, string> = {};
  if (front) {
    body = body.slice(front[0].length);
    for (const [key, value] of Object.entries(readFrontMatter(front[1]!))) {
      if (META_FIELDS.includes(key)) meta[key] = value;
      else draft.issues.push({ level: "warning", code: "unknown-front-matter", params: { field: key } });
    }
  }
  const title = meta.title?.trim();
  // No title in the front matter: a leading "# Title" is the title.
  const result = markdownToBlocks(body, 0, [], draft.issues, title ? { title } : { takeTitle: true });
  if (!title && result.title) meta.title = result.title;
  readMeta(draft, meta, name);
  draft.blocks = result.blocks;
  checkBlocks(draft);
  return draft;
}

/** `key: value` lines, quoted or not, and `key: >` / `key: |` followed by indented lines. */
function readFrontMatter(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = source.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const match = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(lines[i]!);
    if (!match) continue;
    let value = match[2]!.trim();
    if (/^[>|][+-]?$/.test(value)) {
      const folded = value.startsWith(">");
      const parts: string[] = [];
      while (i + 1 < lines.length && /^(\s|$)/.test(lines[i + 1]!)) parts.push(lines[++i]!.trim());
      value = parts.join(folded ? " " : "\n").trim();
    } else if (/^(["']).*\1$/.test(value)) {
      value = value.startsWith('"') ? safeJsonString(value) : value.slice(1, -1).replace(/''/g, "'");
    }
    out[match[1]!.toLowerCase()] = value;
  }
  return out;
}

function safeJsonString(value: string): string {
  try {
    return JSON.parse(value) as string;
  } catch {
    return value.slice(1, -1);
  }
}

/** Checks of the blocks that can't be fixed on the page: lengths, sizes and the number of blocks. */
function checkBlocks(draft: InfoImportDraft) {
  let count = 0;
  const walk = (blocks: InfoImportBlock[], where: string[]) => {
    for (const block of blocks) {
      count++;
      const at = where.join(" › ") || "–";
      if (block.type === "chapter") {
        if (runeLength(block.heading) > INFO_IMPORT_LIMITS.heading)
          draft.issues.push({ level: "error", code: "heading-too-long", params: { heading: shorten(block.heading), max: INFO_IMPORT_LIMITS.heading } });
        walk(block.blocks, [...where, block.heading || "…"]);
      } else if (block.type === "image") {
        if (runeLength(block.caption) > INFO_IMPORT_LIMITS.caption) draft.issues.push({ level: "error", code: "caption-too-long", params: { where: at, max: INFO_IMPORT_LIMITS.caption } });
      } else if (new TextEncoder().encode(JSON.stringify(block.content)).length > INFO_IMPORT_LIMITS.contentBytes) {
        draft.issues.push({ level: "error", code: "text-too-large", params: { where: at } });
      }
    }
  };
  walk(draft.blocks, []);
  if (count > INFO_IMPORT_LIMITS.blocks) draft.issues.push({ level: "error", code: "too-many-blocks", params: { max: INFO_IMPORT_LIMITS.blocks } });
  if (!count && !draft.issues.some((issue) => issue.level === "error")) draft.issues.push({ level: "warning", code: "empty-document" });
}

// --- Markdown -------------------------------------------------------------------------------------------

const marked = new Marked({ gfm: true });
marked.use({
  extensions: [
    {
      name: "docLink",
      level: "inline",
      start: (src: string) => src.indexOf("[["),
      tokenizer(src: string) {
        const match = /^\[\[([^[\]\n]{1,200})\]\]/.exec(src);
        if (match) return { type: "docLink", raw: match[0], title: match[1]!.trim() };
      },
    },
  ],
});

/** A paragraph that marked left as text because the path has spaces: ![caption](my shot.png). */
const LOOSE_IMAGE = /^!\[([^\]]*)\]\(\s*<?([^)>]+?)>?(?:\s+"([^"]*)")?\s*\)$/;

/**
 * Markdown to blocks. Headings become chapters, relative to the shallowest heading in the text and to
 * `depth`, the chapters around the text. Headings that would nest too deep become bold paragraphs.
 * A leading heading equal to `title` only repeats the document's title and is dropped. With `takeTitle`,
 * a leading h1 is the title.
 */
function markdownToBlocks(source: string, depth: number, where: string[], issues: InfoImportIssue[], options: { title?: string; takeTitle?: boolean }): { blocks: InfoImportBlock[]; title?: string } {
  const tokens = marked.lexer(source.replace(/\r\n?/g, "\n"));
  let foundTitle: string | undefined;
  const first = tokens.findIndex((token) => token.type !== "space");
  const lead = tokens[first];
  if (lead?.type === "heading") {
    const text = plainText((lead as Tokens.Heading).tokens);
    if ((options.title && sameTitle(text, options.title)) || (options.takeTitle && (lead as Tokens.Heading).depth === 1)) {
      tokens.splice(first, 1);
      if (options.takeTitle) foundTitle = text;
    }
  }

  const headings = tokens.filter((token): token is Tokens.Heading => token.type === "heading");
  const shallowest = Math.min(...headings.map((heading) => heading.depth));
  const root: InfoImportBlock[] = [];
  const stack: { level: number; chapter: Extract<InfoImportBlock, { type: "chapter" }> }[] = [];
  let text: PmNode[] = [];
  const container = () => stack.at(-1)?.chapter.blocks ?? root;
  const at = () => [...where, ...stack.map((entry) => entry.chapter.heading || "…")].join(" › ") || "–";
  const ctx: Ctx = { issues, at };
  const flush = () => {
    if (text.length) container().push({ type: "text", content: { type: "doc", content: text } });
    text = [];
  };

  for (const token of tokens) {
    if (token.type === "heading") {
      const heading = token as Tokens.Heading;
      const level = heading.depth - shallowest + 1;
      // The chapters this heading closes: the same level or deeper.
      let open = stack.length;
      while (open && stack[open - 1]!.level >= level) open--;
      const label = plainText(heading.tokens);
      if (depth + open + 1 > MAX_CHAPTER_DEPTH) {
        issues.push({ level: "warning", code: "heading-flattened", params: { heading: shorten(label) } });
        text.push({ type: "paragraph", content: inline(heading.tokens, [{ type: "bold" }], ctx) });
        continue;
      }
      // The text so far belongs to the chapter it was written in, before that chapter is closed.
      flush();
      stack.length = open;
      const chapter = { type: "chapter" as const, heading: label, blocks: [] };
      container().push(chapter);
      stack.push({ level, chapter });
      continue;
    }
    if (token.type === "paragraph") {
      const paragraph = token as Tokens.Paragraph;
      const loose = LOOSE_IMAGE.exec(paragraph.text.trim());
      if (loose) {
        flush();
        container().push(imageBlock(loose[2]!, loose[1] || loose[3] || "", ctx));
        continue;
      }
      // Split around images: each one becomes an image block between the text before and after it.
      let segment: Token[] = [];
      const emit = () => {
        if (segment.some((part) => !(part.type === "text" && !part.raw.trim()) && part.type !== "br")) text.push(...paragraphNodes(segment, ctx));
        segment = [];
      };
      for (const part of paragraph.tokens) {
        if (part.type === "image") {
          emit();
          flush();
          container().push(imageBlock((part as Tokens.Image).href, (part as Tokens.Image).text || (part as Tokens.Image).title || "", ctx));
        } else segment.push(part);
      }
      emit();
      continue;
    }
    text.push(...blockNodes([token], ctx));
  }
  flush();
  return { blocks: root, title: foundTitle };
}

type Ctx = { issues: InfoImportIssue[]; at: () => string };

function imageBlock(href: string, caption: string, ctx: Ctx): InfoImportBlock {
  if (/^(https?:|data:)/i.test(href.trim())) ctx.issues.push({ level: "warning", code: "image-remote", params: { href: shorten(href.trim(), 80) } });
  return { type: "image", file: fileKey(href), caption: caption.trim() };
}

/** The name an image file is matched by: the last part of the path, without query, decoded, lower case. */
export function fileKey(path: string): string {
  const last = path.trim().split(/[?#]/)[0]!.split(/[\\/]/).pop() ?? "";
  try {
    return decodeURIComponent(last).toLowerCase();
  } catch {
    return last.toLowerCase();
  }
}

function paragraphNodes(tokens: Token[], ctx: Ctx): PmNode[] {
  const content = trimBreaks(inline(tokens, [], ctx));
  return content.length ? [{ type: "paragraph", content }] : [];
}

/** Line breaks at the edges of a paragraph that lost an image. */
function trimBreaks(nodes: PmNode[]): PmNode[] {
  while (nodes[0]?.type === "hardBreak") nodes.shift();
  while (nodes.at(-1)?.type === "hardBreak") nodes.pop();
  return nodes;
}

function blockNodes(tokens: Token[], ctx: Ctx): PmNode[] {
  const out: PmNode[] = [];
  for (const token of tokens) {
    switch (token.type) {
      case "paragraph":
        out.push(...paragraphNodes((token as Tokens.Paragraph).tokens, ctx));
        break;
      case "text": {
        const t = token as Tokens.Text;
        out.push(...paragraphNodes(t.tokens ?? [{ type: "text", raw: t.raw, text: t.text } as Tokens.Text], ctx));
        break;
      }
      case "heading":
        out.push({ type: "paragraph", content: inline((token as Tokens.Heading).tokens, [{ type: "bold" }], ctx) });
        break;
      case "code": {
        const code = token as Tokens.Code;
        out.push({ type: "codeBlock", attrs: { language: code.lang?.trim().split(/\s+/)[0] || null }, ...(code.text ? { content: [{ type: "text", text: code.text }] } : {}) });
        break;
      }
      case "blockquote": {
        const content = blockNodes((token as Tokens.Blockquote).tokens, ctx);
        out.push({ type: "blockquote", content: content.length ? content : [{ type: "paragraph" }] });
        break;
      }
      case "list":
        out.push(listNode(token as Tokens.List, ctx));
        break;
      case "table":
        out.push(tableNode(token as Tokens.Table, ctx));
        break;
      case "hr":
        out.push({ type: "horizontalRule" });
        break;
      case "html": {
        const raw = (token as Tokens.HTML).text.trim();
        if (!raw || /^<!--[\s\S]*-->$/.test(raw)) break;
        ctx.issues.push({ level: "warning", code: "html-as-text", params: { where: ctx.at() } });
        out.push({ type: "paragraph", content: [{ type: "text", text: raw }] });
        break;
      }
      case "space":
      case "def":
        break;
      default:
        if ("text" in token && typeof token.text === "string" && token.text.trim()) out.push({ type: "paragraph", content: [{ type: "text", text: token.text }] });
    }
  }
  return out;
}

function listNode(list: Tokens.List, ctx: Ctx): PmNode {
  const items = list.items.map((item): PmNode => {
    const content = blockNodes(
      item.tokens.filter((token) => token.type !== "checkbox"),
      ctx
    );
    if (content[0]?.type !== "paragraph") content.unshift({ type: "paragraph" });
    if (item.task) {
      const first = content[0]!;
      first.content = mergeText([{ type: "text", text: item.checked ? "☑ " : "☐ " }, ...(first.content ?? [])]);
    }
    return { type: "listItem", content };
  });
  if (!list.ordered) return { type: "bulletList", content: items };
  const start = typeof list.start === "number" ? list.start : 1;
  return { type: "orderedList", attrs: { start }, content: items };
}

function tableNode(table: Tokens.Table, ctx: Ctx): PmNode {
  const cell = (entry: Tokens.TableCell, header: boolean): PmNode => {
    const content = trimBreaks(inline(entry.tokens, [], ctx));
    return {
      type: header ? "tableHeader" : "tableCell",
      attrs: { colspan: 1, rowspan: 1, colwidth: null },
      content: [content.length ? { type: "paragraph", content } : { type: "paragraph" }],
    };
  };
  const rows = [table.header.map((entry) => cell(entry, true)), ...table.rows.map((row) => row.map((entry) => cell(entry, false)))];
  return { type: "table", content: rows.map((cells) => ({ type: "tableRow", content: cells })) };
}

const SAFE_HREF = /^(https?:\/\/[^\s/]+|mailto:\S+)/i;

function inline(tokens: Token[] | undefined, marks: PmMark[], ctx: Ctx): PmNode[] {
  const out: PmNode[] = [];
  const push = (text: string, withMarks: PmMark[] = marks) => {
    if (text) out.push(withMarks.length ? { type: "text", text, marks: withMarks } : { type: "text", text });
  };
  const nested = (children: Token[] | undefined, mark: PmMark) => out.push(...inline(children, [...marks.filter((m) => m.type !== mark.type), mark], ctx));

  for (const token of tokens ?? []) {
    switch (token.type) {
      case "text": {
        const t = token as Tokens.Text;
        if (t.tokens?.length) out.push(...inline(t.tokens, marks, ctx));
        else push(decodeEntities(t.text));
        break;
      }
      case "escape":
        push((token as Tokens.Escape).text);
        break;
      case "strong":
        nested((token as Tokens.Strong).tokens, { type: "bold" });
        break;
      case "em":
        nested((token as Tokens.Em).tokens, { type: "italic" });
        break;
      case "del":
        nested((token as Tokens.Del).tokens, { type: "strike" });
        break;
      case "codespan":
        // The code mark can't be combined with others in the editor.
        push((token as Tokens.Codespan).text, [{ type: "code" }]);
        break;
      case "link": {
        const link = token as Tokens.Link;
        const href = link.href.trim();
        if (SAFE_HREF.test(href)) nested(link.tokens, { type: "link", attrs: { href } });
        else {
          ctx.issues.push({ level: "warning", code: "link-unsupported", params: { href: shorten(href, 80) } });
          out.push(...inline(link.tokens, marks, ctx));
        }
        break;
      }
      case "image":
        // Images in lists, quotes or tables can't be blocks of their own: their caption stays as text.
        ctx.issues.push({ level: "warning", code: "image-inline", params: { where: ctx.at() } });
        push((token as Tokens.Image).text);
        break;
      case "br":
        out.push({ type: "hardBreak" });
        break;
      case "html": {
        const raw = (token as Tokens.Tag).text;
        if (/^<br\s*\/?>$/i.test(raw.trim())) out.push({ type: "hardBreak" });
        else if (!/^<!--[\s\S]*-->$/.test(raw.trim())) {
          ctx.issues.push({ level: "warning", code: "html-as-text", params: { where: ctx.at() } });
          push(raw);
        }
        break;
      }
      case "docLink":
        out.push({ type: "docLink", attrs: { title: (token as unknown as { title: string }).title } });
        break;
      case "checkbox":
        push((token as Tokens.Checkbox).checked ? "☑ " : "☐ ");
        break;
      default:
        if ("text" in token && typeof token.text === "string") push(decodeEntities(token.text));
    }
  }
  return mergeText(out);
}

/** Joins neighbouring text nodes with the same marks, as the editor would. Leaves the nodes given unchanged. */
function mergeText(nodes: PmNode[]): PmNode[] {
  const out: PmNode[] = [];
  for (const node of nodes) {
    const last = out.at(-1);
    if (node.type === "text" && last?.type === "text" && JSON.stringify(last.marks ?? []) === JSON.stringify(node.marks ?? [])) {
      out[out.length - 1] = { ...last, text: (last.text ?? "") + (node.text ?? "") };
    } else out.push(node);
  }
  return out;
}

function plainText(tokens: Token[] | undefined): string {
  return (tokens ?? [])
    .map((token) => {
      if (token.type === "docLink") return (token as unknown as { title: string }).title;
      if ("tokens" in token && token.tokens?.length) return plainText(token.tokens);
      return "text" in token && typeof token.text === "string" ? decodeEntities(token.text) : "";
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

// --- TipTap JSON written by hand -----------------------------------------------------------------------

const ALLOWED_NODES = new Set([
  "doc",
  "paragraph",
  "text",
  "hardBreak",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "horizontalRule",
  "table",
  "tableRow",
  "tableHeader",
  "tableCell",
  "docLink",
]);
const ALLOWED_MARKS = new Set(["bold", "italic", "strike", "underline", "code", "link"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The API's content check (services/info/content.go), plus docLinks by `title` that are resolved here. */
function isTipTapDoc(value: unknown): value is TipTapDoc {
  const check = (node: unknown, depth: number): boolean => {
    if (!isObject(node) || typeof node.type !== "string" || !ALLOWED_NODES.has(node.type) || depth > 64) return false;
    if ((node.type === "doc") !== (depth === 0)) return false;
    if (node.type === "text") {
      if (typeof node.text !== "string" || !node.text || node.content !== undefined) return false;
      return (node.marks === undefined || (Array.isArray(node.marks) && node.marks.every(isAllowedMark))) && Object.keys(node).every((key) => ["type", "text", "marks"].includes(key));
    }
    if (node.text !== undefined || node.marks !== undefined) return false;
    if (node.type === "docLink") {
      const attrs = isObject(node.attrs) ? node.attrs : {};
      return node.content === undefined && ((typeof attrs.id === "string" && UUID.test(attrs.id)) || (typeof attrs.title === "string" && !!attrs.title.trim()));
    }
    if (node.content === undefined) return true;
    return Array.isArray(node.content) && node.content.every((child) => check(child, depth + 1));
  };
  return check(value, 0);
}

function isAllowedMark(mark: unknown): boolean {
  if (!isObject(mark) || typeof mark.type !== "string" || !ALLOWED_MARKS.has(mark.type)) return false;
  if (mark.type !== "link") return true;
  return isObject(mark.attrs) && typeof mark.attrs.href === "string" && SAFE_HREF.test(mark.attrs.href.trim());
}

// --- Checks that depend on the page: fields, links, images ---------------------------------------------

export type InfoImportContext = {
  /** Lower-case title → ID, of the existing documents and of the documents in this import. */
  titles: Map<string, string>;
  /** Lower-case titles of the existing documents. */
  existing: Set<string>;
  /** How often each lower-case title occurs in this import. */
  batchTitles: Map<string, number>;
  /** Image files by `fileKey`. */
  files: Map<string, File>;
};

export function sameTitle(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** The issues from reading the file and of the fields; every error that keeps the draft from being imported. */
export function infoImportFieldIssues(draft: InfoImportDraft): InfoImportIssue[] {
  const issues = [...draft.issues];
  const title = draft.title.trim();
  if (!title) issues.push({ level: "error", code: "title-missing" });
  else if (runeLength(title) > INFO_IMPORT_LIMITS.title) issues.push({ level: "error", code: "title-too-long", params: { max: INFO_IMPORT_LIMITS.title } });
  if (runeLength(draft.summary.trim()) > INFO_IMPORT_LIMITS.summary) issues.push({ level: "error", code: "summary-too-long", params: { max: INFO_IMPORT_LIMITS.summary } });
  if (!INFO_CATEGORIES.some((entry) => entry.key === draft.category))
    issues.push({ level: "error", code: draft.category ? "category-invalid" : "category-missing", params: { value: draft.category } });
  if (!INFO_VISIBILITIES.includes(draft.visibility as InfoVisibility)) issues.push({ level: "error", code: "visibility-invalid", params: { value: draft.visibility } });
  return issues;
}

/** All of the draft's issues: `infoImportFieldIssues`, and warnings about its title, links and images. */
export function infoImportIssues(draft: InfoImportDraft, ctx: InfoImportContext): InfoImportIssue[] {
  const issues = infoImportFieldIssues(draft);
  const title = draft.title.trim();
  if (title && ctx.existing.has(title.toLowerCase())) issues.push({ level: "warning", code: "title-exists" });
  if (title && (ctx.batchTitles.get(title.toLowerCase()) ?? 0) > 1) issues.push({ level: "warning", code: "title-twice" });

  for (const missing of resolveInfoImportLinks(draft.blocks, ctx.titles).unresolved) issues.push({ level: "warning", code: "link-unresolved", params: { title: missing } });
  for (const file of infoImportImageFiles(draft.blocks)) {
    if (!file) issues.push({ level: "warning", code: "image-no-file" });
    else if (!ctx.files.has(file)) issues.push({ level: "warning", code: "image-missing", params: { file } });
  }
  // The same finding twice (two HTML tags in one chapter) says nothing new.
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = JSON.stringify(issue);
    return !seen.has(key) && !!seen.add(key);
  });
}

/** The image blocks' file keys, in reading order ("" for an image block without a file). */
export function infoImportImageFiles(blocks: InfoImportBlock[]): string[] {
  return blocks.flatMap((block) => (block.type === "image" ? [block.file] : block.type === "chapter" ? infoImportImageFiles(block.blocks) : []));
}

/** The image blocks of a document from the API, in reading order: the same order as `infoImportImageFiles`. */
export function infoImageBlockIds(document: InfoDocument): string[] {
  return buildInfoTree(document.blocks)
    .order.filter((node) => node.block.type === "image")
    .map((node) => node.block.id);
}

/** docLinks by title get the target's ID; a title that matches nothing stays as plain text. */
export function resolveInfoImportLinks(blocks: InfoImportBlock[], titles: Map<string, string>): { blocks: InfoImportBlock[]; unresolved: string[] } {
  const unresolved = new Set<string>();
  const resolveNode = (node: PmNode): PmNode[] => {
    if (node.type === "docLink") {
      const id = node.attrs?.id;
      if (typeof id === "string" && UUID.test(id)) return [{ type: "docLink", attrs: { id } }];
      const title = String(node.attrs?.title ?? "").trim();
      const target = titles.get(title.toLowerCase());
      if (target) return [{ type: "docLink", attrs: { id: target } }];
      unresolved.add(title);
      return [{ type: "text", text: title }];
    }
    if (!node.content) return [node];
    return [{ ...node, content: mergeText(node.content.flatMap(resolveNode)) }];
  };
  const walk = (list: InfoImportBlock[]): InfoImportBlock[] =>
    list.map((block) => {
      if (block.type === "chapter") return { ...block, blocks: walk(block.blocks) };
      if (block.type === "text") return { ...block, content: resolveNode(block.content as PmNode)[0] as TipTapDoc };
      return block;
    });
  return { blocks: walk(blocks), unresolved: [...unresolved] };
}

/** The request body for `POST info/import`. */
export function infoImportBody(drafts: InfoImportDraft[], titles: Map<string, string>): ImportInfoDocumentsBody {
  const toBody = (blocks: InfoImportBlock[]): ImportInfoBlockBody[] =>
    blocks.map((block) => {
      if (block.type === "chapter") return { type: "chapter", heading: block.heading, blocks: toBody(block.blocks) };
      if (block.type === "text") return { type: "text", content: block.content };
      return { type: "image", caption: block.caption };
    });
  return {
    documents: drafts.map((draft) => ({
      id: draft.id,
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      category: draft.category as InfoCategory,
      visibility: draft.visibility as InfoVisibility,
      blocks: toBody(resolveInfoImportLinks(draft.blocks, titles).blocks),
    })),
  };
}

/** Chapters, text blocks and images of a draft, for its card. */
export function infoImportCounts(blocks: InfoImportBlock[]): { chapters: number; texts: number; images: number } {
  const counts = { chapters: 0, texts: 0, images: 0 };
  const walk = (list: InfoImportBlock[]) => {
    for (const block of list) {
      if (block.type === "chapter") {
        counts.chapters++;
        walk(block.blocks);
      } else if (block.type === "text") counts.texts++;
      else counts.images++;
    }
  };
  walk(blocks);
  return counts;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Characters as the API counts them (runes), not UTF-16 units. */
function runeLength(text: string) {
  return [...text].length;
}

function shorten(text: string, max = 60) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
