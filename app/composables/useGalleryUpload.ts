/** Refresh this long before the access token expires (same margin as plugins/api.ts). */
const EXPIRY_MARGIN_MS = 30_000;

type UploadResponse = { status: number; data: unknown };

/** An error shaped like ofetch's FetchError, so `getApiError` and `useApiError` read it. No `response`: a network error. */
function uploadError(response?: UploadResponse) {
  const error = new Error(response ? `Upload failed with ${response.status}` : "Upload failed: no response");
  error.name = "FetchError";
  return Object.assign(error, { statusCode: response?.status, data: response?.data, response });
}

/**
 * Uploads gallery images with byte progress, which `fetch` can't report. Sends the session the
 * same way the `$api` client does (Bearer token plus the refresh cookie) and retries once after
 * a refresh when the API answers 401.
 */
export function useGalleryUpload() {
  const { $session } = useNuxtApp();
  const auth = useAuthStore();
  const base = useRuntimeConfig().public.API_BASE_URL as string;
  const url = new URL("gallery/images", base.endsWith("/") ? base : `${base}/`).toString();

  function send(body: FormData, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<UploadResponse> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.withCredentials = true;
      if (auth.token) xhr.setRequestHeader("Authorization", `Bearer ${auth.token}`);
      xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
      xhr.onload = () => {
        let data: unknown = null;
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          // Not JSON, e.g. a proxy's error page.
        }
        resolve({ status: xhr.status, data });
      };
      xhr.onerror = () => reject(uploadError());
      xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
      signal?.addEventListener("abort", () => xhr.abort(), { once: true });
      xhr.send(body);
    });
  }

  async function upload(file: File, fields: GalleryUploadFields, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<GalleryImage> {
    if (auth.token && (auth.expiresAt ?? 0) - Date.now() < EXPIRY_MARGIN_MS) {
      if ((await $session.refresh()) === "invalid") await $session.end();
    }
    const body = galleryUploadForm(file, fields);
    let response = await send(body, onProgress, signal);
    if (response.status === 401) {
      const result = await $session.refresh();
      if (result === "invalid") await $session.end();
      if (result === "ok") {
        onProgress(0);
        response = await send(body, onProgress, signal);
      }
    }
    if (response.status >= 200 && response.status < 300) return response.data as GalleryImage;
    throw uploadError(response);
  }

  return { upload };
}
