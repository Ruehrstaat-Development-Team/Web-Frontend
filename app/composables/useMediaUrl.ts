/** Resolves an image path from the API (`media/<id>/<size>?…`) against the API base URL. */
export function useMediaUrl() {
  const base = useRuntimeConfig().public.API_BASE_URL as string;
  return (path: string) => new URL(path, base.endsWith("/") ? base : `${base}/`).toString();
}
