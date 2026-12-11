declare global {
  /** An uploaded file in its sizes. URLs are relative to the API's /v1/ root; resolve them with `useMediaUrl`. Hidden images carry a signature. */
  type GalleryMedia = { id: string; width: number; height: number; urls: MediaUrls };

  type GalleryImage = {
    id: string;
    /** Optional, up to 120 characters. */
    title: string;
    /** Optional, up to 1000 characters. */
    description: string;
    albumId: string | null;
    carrier: { id: string; name: string; callsign: string } | null;
    /** null when the uploader's account is gone. */
    uploader: { id: string; cmdrName: string } | null;
    /** Only staff and the uploader see hidden images. */
    hidden: boolean;
    createdAt: string;
    updatedAt: string;
    image: GalleryMedia | null;
  };

  /** 48 images per page, newest first. */
  type GalleryImagePage = { items: GalleryImage[]; nextCursor: string | null };

  type GalleryAlbum = {
    id: string;
    title: string;
    description: string;
    /** The cover staff picked, when the viewer may see it. */
    coverImageId: string | null;
    /** The picked cover, or else the album's newest image the viewer may see. */
    cover: GalleryMedia | null;
    /** Images in the album that the viewer may see. */
    imageCount: number;
    createdAt: string;
    updatedAt: string;
  };

  /** `album`: an album ID, or `none` for images without an album. */
  type GalleryImageQuery = { album?: string; carrier?: string; cursor?: string };

  type GalleryUploadFields = { title?: string; description?: string; albumId?: string; carrierId?: string };

  /** null clears the album or carrier. Only staff may change `hidden`. */
  type UpdateGalleryImageBody = { title?: string; description?: string; albumId?: string | null; carrierId?: string | null; hidden?: boolean };

  type CreateGalleryAlbumBody = { title: string; description: string };

  /** The cover must be an image of this album; null goes back to the newest image. */
  type UpdateGalleryAlbumBody = { title?: string; description?: string; coverImageId?: string | null };
}

export {};
