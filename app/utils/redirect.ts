/**
 * Accepts only same-origin, absolute *paths* ("/en/carrier?x=1") as post-login targets,
 * so `?redirect=https://evil.example` or `//evil.example` cannot bounce users off-site.
 */
export function safeRedirectTarget(value: unknown): string | null {
  const target = Array.isArray(value) ? value[0] : value;
  if (typeof target !== "string" || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return null;
  return target;
}
