import { useState, useEffect } from 'react';

/**
 * Access-code permission tiers.
 *
 * Codes live in localStorage 'rf-access-codes' as { [code]: { tier, label } }.
 * The active session (code + tier) is persisted on unlock in
 * 'rf-active-code' / 'rf-active-tier'. 0622 is the protected super-admin code:
 * it can never be removed or downgraded.
 */

const CODES_KEY = 'rf-access-codes';
const ACTIVE_CODE_KEY = 'rf-active-code';
const ACTIVE_TIER_KEY = 'rf-active-tier';

export const SUPER_CODE = '0622';

export const DEFAULT_CODES = {
  [SUPER_CODE]: { tier: 'super', label: 'Super Admin' },
  '0000': { tier: 'admin', label: 'Admin' },
};

const TIER_LABELS = { super: 'Super Admin', admin: 'Admin' };

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function getCodes() {
  const c = readJSON(CODES_KEY, null);
  if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length === 0) {
    return { ...DEFAULT_CODES };
  }
  // 0622 is always present and always super.
  if (!c[SUPER_CODE]) c[SUPER_CODE] = { ...DEFAULT_CODES[SUPER_CODE] };
  c[SUPER_CODE] = { tier: 'super', label: c[SUPER_CODE].label || 'Super Admin' };
  return c;
}

export function saveCodes(map) {
  const next = { ...map };
  if (!next[SUPER_CODE]) next[SUPER_CODE] = { ...DEFAULT_CODES[SUPER_CODE] };
  next[SUPER_CODE] = { tier: 'super', label: next[SUPER_CODE].label || 'Super Admin' };
  localStorage.setItem(CODES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('rf-codes-changed'));
  return next;
}

export function resolveCode(code) {
  if (!code) return null;
  const entry = getCodes()[code];
  if (!entry) return null;
  const tier = entry.tier === 'super' ? 'super' : 'admin';
  return { code, tier, label: entry.label || TIER_LABELS[tier] };
}

export function getActiveCode() {
  return localStorage.getItem(ACTIVE_CODE_KEY) || '';
}
export function getActiveTier() {
  return localStorage.getItem(ACTIVE_TIER_KEY) || 'admin';
}

export function setActiveSession(code, tier) {
  localStorage.setItem(ACTIVE_CODE_KEY, code);
  localStorage.setItem(ACTIVE_TIER_KEY, tier === 'super' ? 'super' : 'admin');
  window.dispatchEvent(new Event('rf-auth-changed'));
}

export function clearActiveSession() {
  localStorage.removeItem(ACTIVE_CODE_KEY);
  localStorage.removeItem(ACTIVE_TIER_KEY);
  window.dispatchEvent(new Event('rf-auth-changed'));
}

export function isSuperAdminSync() {
  return getActiveTier() === 'super';
}

/** Can the current viewer see this question/session/report record? */
export function canSeeItemSync(item) {
  if (!item) return true;
  if (getActiveTier() === 'super') return true;
  if (item.creator_code === SUPER_CODE) return false;
  if (item.visible_to_admins === false) return false;
  return true;
}

/** Stamp creator_code + visible_to_admins on a newly-created record. */
export function stampCreator(item = {}) {
  return {
    ...item,
    creator_code: getActiveCode() || SUPER_CODE,
    visible_to_admins: item.visible_to_admins !== false,
  };
}

export function canManageCodesSync() { return isSuperAdminSync(); }
export function canRemoveTrainerSync() { return isSuperAdminSync(); }
export function canSeeDeletedSessionsSync() { return isSuperAdminSync(); }

/**
 * React hook — re-renders when codes or the active session change.
 */
export function usePermissions() {
  const [codes, setCodes] = useState(getCodes());
  const [activeCode, setActiveCode] = useState(getActiveCode());
  const [activeTier, setActiveTier] = useState(getActiveTier());

  useEffect(() => {
    const sync = () => {
      setCodes(getCodes());
      setActiveCode(getActiveCode());
      setActiveTier(getActiveTier());
    };
    window.addEventListener('rf-codes-changed', sync);
    window.addEventListener('rf-auth-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('rf-codes-changed', sync);
      window.removeEventListener('rf-auth-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isSuper = activeTier === 'super';
  return {
    codes,
    activeCode,
    activeTier,
    activeLabel: (codes[activeCode] && codes[activeCode].label) || TIER_LABELS[activeTier] || 'Admin',
    isSuperAdmin: isSuper,
    canManageCodes: isSuper,
    canRemoveTrainer: isSuper,
    canSeeDeletedSessions: isSuper,
    canSeeItem: (item) => (isSuper ? true : !(item?.creator_code === SUPER_CODE) && item?.visible_to_admins !== false),
    saveCodes,
    setActiveSession,
  };
}