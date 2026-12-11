declare global {
  type InfoCategory =
    "getting-started" | "squadron" | "fleet-carriers" | "ships-outfitting" | "engineering" | "trading" | "mining" | "exploration" | "combat" | "powerplay-bgs" | "on-foot" | "tools" | "other";

  /** public: everyone; members: squadron members and staff; staff: admins and editors. */
  type InfoVisibility = "public" | "members" | "staff";

  type InfoBlockType = "chapter" | "text" | "image";

  /** TipTap (ProseMirror) JSON. */
  type TipTapDoc = { type: "doc"; content?: Record<string, unknown>[] };

  /** Paths relative to the API's /v1/ root; resolve them with `useMediaUrl`. Non-public images carry a signature. */
  type MediaUrls = { thumb: string; display: string; original: string };

  type InfoImage = { id: string; width: number; height: number; urls: MediaUrls };

  type InfoDocumentSummary = {
    id: string;
    title: string;
    summary: string;
    category: InfoCategory;
    visibility: InfoVisibility;
    createdAt: string;
    updatedAt: string;
  };

  type InfoBlock = {
    id: string;
    parentId: string | null;
    type: InfoBlockType;
    /** Order among the siblings, 0..n-1. */
    position: number;
    /** Chapters only. */
    heading: string;
    /** Text blocks only. */
    content?: TipTapDoc;
    /** Image blocks only. */
    caption: string;
    image: InfoImage | null;
    /** Send it back when saving; a stale version is refused with I3001. */
    version: number;
  };

  /** null: the viewer may not read the target. A missing key: the target was deleted. */
  type InfoLinkTarget = { title: string; category: InfoCategory } | null;

  type InfoDocument = InfoDocumentSummary & {
    createdBy: { cmdrName: string } | null;
    updatedBy: { cmdrName: string } | null;
    blocks: InfoBlock[];
    links: Record<string, InfoLinkTarget>;
    backlinks: InfoDocumentSummary[];
  };

  type InfoDocumentQuery = { q?: string; category?: InfoCategory; titleOnly?: boolean; limit?: number };

  type CreateInfoDocumentBody = { title: string; summary: string; category: InfoCategory; visibility: InfoVisibility };

  type UpdateInfoDocumentBody = Partial<CreateInfoDocumentBody>;

  /** Exactly one of heading, content or caption, matching the block's type. */
  type UpdateInfoBlockBody = { version: number; heading?: string; content?: TipTapDoc; caption?: string };

  /** A block of an imported document. Image blocks start empty; their images are uploaded afterwards. */
  type ImportInfoBlockBody = { type: "chapter"; heading: string; blocks: ImportInfoBlockBody[] } | { type: "text"; content: TipTapDoc } | { type: "image"; caption: string };

  /** `id` is optional: chosen by the client, documents of one import can link to each other. */
  type ImportInfoDocumentBody = CreateInfoDocumentBody & { id?: string; blocks: ImportInfoBlockBody[] };

  type ImportInfoDocumentsBody = { documents: ImportInfoDocumentBody[] };
}

export {};
