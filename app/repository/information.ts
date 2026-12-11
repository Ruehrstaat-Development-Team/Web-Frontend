import type { NitroFetchRequest, $Fetch } from "nitropack";

function documentQuery(query?: InfoDocumentQuery) {
  if (!query) return undefined;
  return { ...query, titleOnly: query.titleOnly ? "true" : undefined };
}

export const informationRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  // --- Reading: public/ for visitors, info/ when signed in (members-only and staff documents) ------
  listDocuments(query?: InfoDocumentQuery, signedIn = false) {
    return fetch<InfoDocumentSummary[]>(signedIn ? "info/documents" : "public/info/documents", { method: "GET", query: documentQuery(query) });
  },

  /** 404 (I2001) both for missing documents and for ones the viewer may not read. */
  getDocument(id: string, signedIn = false) {
    return fetch<InfoDocument>(signedIn ? `info/documents/${id}` : `public/info/documents/${id}`, { method: "GET" });
  },

  // --- Staff (admins and editors) ---------------------------------------------------------------------
  createDocument(body: CreateInfoDocumentBody) {
    return fetch<InfoDocument>("info/documents", { method: "POST", body });
  },

  /** Whole documents with their blocks, all or none. Upload the image blocks' images afterwards. */
  importDocuments(body: ImportInfoDocumentsBody) {
    return fetch<{ documents: InfoDocument[] }>("info/import", { method: "POST", body });
  },

  updateDocument(id: string, body: UpdateInfoDocumentBody) {
    return fetch<InfoDocument>(`info/documents/${id}`, { method: "PATCH", body });
  },

  /** Admins only, with a fresh session (A2014). */
  deleteDocument(id: string) {
    return fetch(`info/documents/${id}`, { method: "DELETE" });
  },

  createBlock(id: string, body: { type: InfoBlockType; parentId: string | null; index: number }) {
    return fetch<{ document: InfoDocument; blockId: string }>(`info/documents/${id}/blocks`, { method: "POST", body });
  },

  updateBlock(id: string, blockId: string, body: UpdateInfoBlockBody) {
    return fetch<InfoBlock>(`info/documents/${id}/blocks/${blockId}`, { method: "PATCH", body });
  },

  /** `index` counts the target siblings without the moved block. */
  moveBlock(id: string, blockId: string, body: { parentId: string | null; index: number }) {
    return fetch<InfoDocument>(`info/documents/${id}/blocks/${blockId}/move`, { method: "POST", body });
  },

  /** Also deletes everything nested in the block. */
  deleteBlock(id: string, blockId: string) {
    return fetch<InfoDocument>(`info/documents/${id}/blocks/${blockId}`, { method: "DELETE" });
  },

  uploadBlockImage(id: string, blockId: string, file: File) {
    const body = new FormData();
    body.append("file", file);
    return fetch<InfoBlock>(`info/documents/${id}/blocks/${blockId}/image`, { method: "PUT", body });
  },
});
