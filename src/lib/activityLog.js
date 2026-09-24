import { getActiveCode, getActiveTier, getCodes } from '@/lib/permissions';

/**
 * Transparent history of trainer actions and record changes, persisted to
 * localStorage so every signed-in device on the same browser can review it.
 * Activity log = discrete trainer/admin actions (sign-in, code changes, lock).
 * Version log = every record create/update/delete, captured centrally in the
 * cloud data layer so individual pages don't have to instrument themselves.
 */

const ACTIVITY_KEY = 'rf-activity-log';
const VERSION_KEY = 'rf-version-log';
const CAP = 500;

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function write(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr.slice(0, CAP)));
  window.dispatchEvent(new Event('rf-logs-changed'));
}

export function getActor() {
  const code = getActiveCode();
  const codes = getCodes();
  const tier = getActiveTier();
  return {
    code: code || '—',
    tier,
    label: (codes[code] && codes[code].label) || (tier === 'super' ? 'Super Admin' : 'Admin'),
  };
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function logActivity(action, details = {}) {
  const a = getActor();
  const entry = { id: newId(), ts: new Date().toISOString(), action, ...a, details };
  write(ACTIVITY_KEY, [entry, ...read(ACTIVITY_KEY)]);
  return entry;
}

export function logVersionEntries(entries) {
  if (!entries || !entries.length) return;
  const a = getActor();
  const stamped = entries.map((e) => ({ id: newId(), ts: new Date().toISOString(), ...a, ...e }));
  write(VERSION_KEY, [...stamped.reverse(), ...read(VERSION_KEY)]);
}

export function getActivityLog() { return read(ACTIVITY_KEY); }
export function getVersionLog() { return read(VERSION_KEY); }
export function clearActivityLog() { write(ACTIVITY_KEY, []); }
export function clearVersionLog() { write(VERSION_KEY, []); }