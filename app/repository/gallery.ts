import type { NitroFetchRequest, $Fetch } from "nitropack";

/** Multipart body for an upload: the file plus the optional fields the API reads. */
export function galleryUploadForm(file: File, fields: GalleryUploadFields = {}) {
  const body = new FormData();
  body.append("file", file);
  for (const [key, value] of Object.entries(fields)) if (value) body.append(key, value);
  return body;
}

export const galleryRepository = <T>(fetch: $Fetch<T, NitroFetchRequest>) => ({
  // --- Reading: public/ for visitors, gallery/ when signed in (adds hidden images for staff and their uploader) ---
  listImages(query?: GalleryImageQuery, signedIn = false) {
    return fetch<GalleryImagePage>(signedIn ? "gallery/images" : "public/gallery/images", { method: "GET", query });
  },

  listAlbums(signedIn = false) {
    return fetch<GalleryAlbum[]>(signedIn ? "gallery/albums" : "public/gallery/albums", { method: "GET" });
  },

  // --- Members and staff -----------------------------------------------------------------------------------
  /** Without progress; the gallery page uses `useGalleryUpload` to show it. */
  uploadImage(file: File, fields?: GalleryUploadFields) {
    return fetch<GalleryImage>("gallery/images", { method: "POST", body: galleryUploadForm(file, fields) });
  },

  /** The uploader or staff. */
  updateImage(id: string, body: UpdateGalleryImageBody) {
    return fetch<GalleryImage>(`gallery/images/${id}`, { method: "PATCH", body });
  },

  /** The uploader or staff. */
  deleteImage(id: string) {
    return fetch(`gallery/images/${id}`, { method: "DELETE" });
  },

  // --- Staff (admins and editors) --------------------------------------------------------------------------
  createAlbum(body: CreateGalleryAlbumBody) {
    return fetch<GalleryAlbum>("gallery/albums", { method: "POST", body });
  },

  updateAlbum(id: string, body: UpdateGalleryAlbumBody) {
    return fetch<GalleryAlbum>(`gallery/albums/${id}`, { method: "PATCH", body });
  },

  /** The album's images stay in the gallery without an album. */
  deleteAlbum(id: string) {
    return fetch(`gallery/albums/${id}`, { method: "DELETE" });
  },
});
