import { INFO_CATEGORIES } from "./information";
import { INFO_IMPORT_LIMITS } from "./infoImport";

/** English names of the categories, for the AI instructions (the AI reads English best). */
const CATEGORY_NAMES: Record<InfoCategory, string> = {
  "getting-started": "Getting started",
  squadron: "Squadron & rules",
  "fleet-carriers": "Fleet carriers",
  "ships-outfitting": "Ships & outfitting",
  engineering: "Engineering",
  trading: "Trading & hauling",
  mining: "Mining",
  exploration: "Exploration & exobiology",
  combat: "Combat & AX",
  "powerplay-bgs": "Powerplay & BGS",
  "on-foot": "On foot (Odyssey)",
  tools: "Tools & resources",
  other: "Other",
};

/** A short document in the import format: offered as a download and shown to the AI. */
export const INFO_IMPORT_EXAMPLE = {
  title: "Carrier jump checklist",
  summary: "What to check before you schedule a fleet carrier jump, and who to tell.",
  category: "fleet-carriers",
  visibility: "members",
  blocks: [
    { type: "text", markdown: "Go through this list **before** you schedule a jump. It takes two minutes and saves a stranded crew." },
    {
      type: "chapter",
      heading: "Before the jump",
      blocks: [
        { type: "text", markdown: "- Fill the fuel tank with tritium\n- Check that nobody is still docked and away\n- Read [[Carrier upkeep]] if the bank balance is low" },
        { type: "image", file: "carrier-navigation.png", caption: "The navigation tab of the carrier management screen" },
      ],
    },
    {
      type: "chapter",
      heading: "Who to tell",
      blocks: [{ type: "text", markdown: "| Channel | When |\n|---|---|\n| #carrier-jumps | When you schedule the jump |\n| In-game squadron chat | Five minutes before departure |" }],
    },
  ],
};

/**
 * Instructions to paste into an AI chat, so it writes documents in the import format. `linkTitles` are
 * documents the AI may link to.
 */
export function infoImportPrompt(linkTitles: string[]): string {
  const L = INFO_IMPORT_LIMITS;
  const categories = INFO_CATEGORIES.map((entry) => `"${entry.key}" (${CATEGORY_NAMES[entry.key]})`).join(", ");
  const links = linkTitles.length ? `\nThese guides exist already. Link to them where they help the reader, using their exact titles:\n${linkTitles.map((title) => `- ${title}`).join("\n")}\n` : "";

  return `Write a guide for "Guides & Info", the knowledge base of the Ruehrstaat squadron in Elite Dangerous. Deliver it as JSON in exactly the format below.

## Format

{
  "title": "…",
  "summary": "…",
  "category": "…",
  "visibility": "members",
  "blocks": [ … ]
}

- title: required, at most ${L.title} characters.
- summary: one or two sentences for the document card and the search results, at most ${L.summary} characters.
- category: one of ${categories}.
- visibility: "public" (everyone), "members" (squadron members) or "staff" (admins and editors). Use "members" unless told otherwise.
- blocks: the content in reading order. There are three kinds of block:
  - {"type": "chapter", "heading": "…", "blocks": [ … ]}: a chapter with its own blocks. Chapters nest at most three levels deep (1, 1.1, 1.1.1) and are numbered automatically, so don't number the headings. Headings: at most ${L.heading} characters.
  - {"type": "text", "markdown": "…"}: text in Markdown, see below.
  - {"type": "image", "file": "…", "caption": "…"}: a screenshot. The image file is uploaded together with the JSON under exactly this file name: lower case, hyphens, no spaces, ending in .png, .jpg or .webp. Captions: at most ${L.caption} characters. Only add image blocks for screenshots I have or will take, and list their file names after the JSON with what each one should show.

## Markdown in text blocks

- Allowed: paragraphs, **bold**, *italic*, ~~strikethrough~~, \`inline code\`, [links](https://…) (https and mailto only), bulleted and numbered lists (also nested), > quotes, code blocks, tables and --- dividers.
- Not allowed: headings (use chapters), images (use image blocks) and HTML.
- Link to another guide with [[Exact title of the guide]].
${links}
## Rules

- Several guides at once: put them in a JSON array [ {…}, {…} ]. They can link to each other with [[Title]].
- In JSON strings, write line breaks as \\n and escape double quotes as \\".
- Reply with the JSON in a single code block. Write nothing else, apart from the list of screenshots.

## Example

${JSON.stringify(INFO_IMPORT_EXAMPLE, null, 2)}
`;
}
