/**
 * Central sub-folder hosting URL resolver (Ruling 538cl).
 *
 * Rewrites any root-absolute path (exactly one leading `/`, never `//`) to an
 * absolute URL under the current page directory (the directory of `document.baseURI`).
 *
 * Returns `input` unchanged when:
 * - `input` is not a root-absolute path (relative, `http(s):`, `//...`, `data:`, `blob:`, empty)
 * - there is no `document` or `document.baseURI`
 * - the base URI is not `http:` or `https:`
 * - URL resolution throws
 * - the page directory is `/` (so at a site root nothing changes at all)
 *
 * Preserves query string and hash. Works for `.../sub/`, `.../sub/index.html?mode=live`,
 * and page directories several segments deep.
 */
export function resolveHostedAssetUrl(input: string, baseURI?: string): string {
  if (typeof input !== 'string' || input.length === 0) return input;
  // Require exactly one leading '/' (root-absolute); leave '//' protocol-relative URLs untouched.
  if (input.charCodeAt(0) !== 47 || (input.length > 1 && input.charCodeAt(1) === 47)) {
    return input;
  }

  const rawBase =
    baseURI !== undefined
      ? baseURI
      : typeof document !== 'undefined' && typeof document.baseURI === 'string'
        ? document.baseURI
        : '';
  if (!rawBase) return input;

  try {
    const base = new URL(rawBase);
    if (base.protocol !== 'http:' && base.protocol !== 'https:') return input;

    const slashIdx = base.pathname.lastIndexOf('/');
    const pageDir = slashIdx >= 0 ? base.pathname.slice(0, slashIdx + 1) : '/';
    if (pageDir === '/') return input;

    const dirUrl = `${base.origin}${pageDir}`;
    // Prefix with './' after stripping the single leading '/' so paths like '/a:b/c'
    // cannot be misread as a URL scheme, while preserving query and hash verbatim.
    return new URL(`./${input.slice(1)}`, dirUrl).href;
  } catch {
    return input;
  }
}
