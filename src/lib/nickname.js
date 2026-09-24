// Participant nickname helpers — format: uppercase letters + 2-digit number, no spaces.
export const NICK_RE = /^[A-Z]+[0-9]{2}$/;

// Strip spaces/symbols, force uppercase, keep only A-Z and 0-9.
export function normalizeNick(raw) {
  if (!raw) return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// The leading letter portion of a (possibly partial) nickname, e.g. "JOHN1" -> "JOHN".
export function nickBase(nick) {
  const m = /^([A-Z]+)/.exec(nick || '');
  return m ? m[1] : '';
}

export function isFormatValid(nick) {
  return NICK_RE.test(nick);
}

// base + 01..99 candidate nicknames for same-base suggestions.
export function candidateNicks(base) {
  const out = [];
  for (let i = 1; i <= 99; i++) out.push(base + String(i).padStart(2, '0'));
  return out;
}