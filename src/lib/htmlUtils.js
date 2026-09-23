/**
 * Small, dependency-free HTML helpers for inline-rich question text.
 * Plain-text questions keep using `text`; only questions with images /
 * formatting carry a `textHtml` payload.
 */

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Strip all markup and collapse whitespace — used for search, exports, autoscale fallback. */
export function stripHtml(html) {
  if (!html) return '';
  if (typeof window === 'undefined') return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

const ALLOWED = {
  p: new Set(),
  br: new Set(),
  img: new Set(['src', 'alt']),
  strong: new Set(),
  em: new Set(),
  u: new Set(),
  s: new Set(),
  b: new Set(),
  i: new Set(),
  ol: new Set(),
  ul: new Set(),
  li: new Set(),
  span: new Set(),
};

/** Allowlist sanitizer: keeps only safe inline tags + images with http(s) srcs. */
export function sanitizeHtml(html) {
  if (!html) return '';
  if (typeof window === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const nodes = [...doc.body.querySelectorAll('*')];
  nodes.forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (!ALLOWED[tag]) {
      const parent = el.parentNode;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
      return;
    }
    [...el.attributes].forEach((a) => {
      if (!ALLOWED[tag].has(a.name)) el.removeAttribute(a.name);
    });
    if (tag === 'img') {
      const src = el.getAttribute('src') || '';
      if (!/^https?:\/\//i.test(src)) el.parentNode.removeChild(el);
    }
  });
  return doc.body.innerHTML;
}