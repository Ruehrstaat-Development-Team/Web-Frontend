/**
 * Email links carry their secret in the URL fragment (never sent to servers or logged).
 * Read it once and drop it from the address bar and the history entry right away, so it
 * does not linger in history, screenshots or shared URLs. Keep the result in memory only.
 */
export function consumeUrlFragment(): URLSearchParams {
  const fragment = window.location.hash.replace(/^#/, "");
  if (fragment) {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }
  return new URLSearchParams(fragment);
}
