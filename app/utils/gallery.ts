/** Same limits the API checks (services/media): PNG, JPEG or WebP up to 32 MiB. */
export const GALLERY_UPLOAD_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const GALLERY_UPLOAD_MAX_BYTES = 32 << 20;

/** Textareas in the gallery forms, styled like `Input`. */
export const TEXTAREA_CLASS =
  "w-full resize-y border-0 border-b border-l-2 border-input bg-muted/60 px-3 py-2 text-sm text-foreground transition-[background-color,border-color,box-shadow] placeholder:text-muted-foreground/70 focus-visible:border-highlight focus-visible:bg-muted focus-visible:shadow-[inset_0_-1px_0_var(--highlight)] focus-visible:outline-none aria-invalid:border-destructive";

export function galleryAlbumOptions(albums: GalleryAlbum[]) {
  return albums.map((album) => ({ value: album.id, label: album.title }));
}

/** Carriers by name. `current` stays pickable even when the carrier list hasn't loaded. */
export function galleryCarrierOptions(carriers: Carrier[], current?: GalleryImage["carrier"]) {
  const options = carriers.map((carrier) => ({ value: carrier.id, label: carrier.name, hint: carrier.callsign }));
  if (current && !options.some((option) => option.value === current.id)) options.push({ value: current.id, label: current.name, hint: current.callsign });
  return options.sort((a, b) => a.label.localeCompare(b.label));
}

/** Whether an image belongs in a list filtered by album ("all", "none" or an ID) and carrier. */
export function galleryImageMatches(image: GalleryImage, album: string, carrier: string | null) {
  if (album === "none" && image.albumId) return false;
  if (album !== "all" && album !== "none" && image.albumId !== album) return false;
  return !carrier || image.carrier?.id === carrier;
}
