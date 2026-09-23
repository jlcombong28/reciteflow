/**
 * Per-session color palette + helpers for full-card recolor.
 * Stores a color *key* on the Session entity; the hex is resolved here so
 * the UI never hardcodes palette values inline.
 */

export const SESSION_COLORS = [
  { key: '', label: 'Default', hex: null },
  { key: 'blue', label: 'Blue', hex: '#2563eb' },
  { key: 'green', label: 'Green', hex: '#16a34a' },
  { key: 'amber', label: 'Amber', hex: '#d97706' },
  { key: 'rose', label: 'Rose', hex: '#e11d48' },
  { key: 'violet', label: 'Violet', hex: '#7c3aed' },
  { key: 'cyan', label: 'Cyan', hex: '#0891b2' },
  { key: 'slate', label: 'Slate', hex: '#475569' },
];

export function sessionHex(color) {
  const c = SESSION_COLORS.find((x) => x.key === (color || ''));
  return c ? c.hex : null;
}

export function hexToRgba(hex, alpha) {
  if (!hex) return null;
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Inline style for a fully recolored card: soft tint background + stronger border.
 * Returns null for the default (no color) so the neutral glass style is used.
 */
export function sessionCardStyle(color) {
  const hex = sessionHex(color);
  if (!hex) return null;
  return {
    backgroundColor: hexToRgba(hex, 0.12),
    borderColor: hexToRgba(hex, 0.4),
  };
}

/** Accent color for headings/badges on a recolored card. */
export function sessionAccent(color) {
  return sessionHex(color) || null;
}