import { useEffect, useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { loadData } from '@/lib/storage';
import { uid, DEFAULT_TRAINERS, DEFAULT_QUESTIONS } from '@/lib/seed';
import { logVersionEntries } from '@/lib/activityLog';

function recordTitle(item) {
  if (!item) return '';
  return item.batchName || item.title || item.name || (item.text ? String(item.text).replace(/<[^>]+>/g, '').trim().slice(0, 60) : '') || item.id;
}

function diffFields(prev, next) {
  const keys = new Set([...Object.keys(prev || {}), ...Object.keys(next || {})]);
  const out = [];
  for (const k of keys) {
    if (k === 'id') continue;
    if (JSON.stringify(prev?.[k]) !== JSON.stringify(next?.[k])) out.push(k);
  }
  return out;
}

/**
 * Cloud-backed, real-time synced collections.
 *
 * useSyncedCollection mirrors the useLocalStorage API ([items, setItems]) but
 * backs onto a Base44 entity with optimistic writes + realtime subscriptions,
 * so every connected user sees the same data instantly. The app's own logical
 * `id` is stored as `ref_id` on the server record; items exposed to the app
 * keep `.id` so all existing cross-references (session.questionIds, etc.)
 * continue to work unchanged.
 */

const LOCAL_KEY = {
  Trainer: 'trainers',
  Question: 'questions',
  QuestionSet: 'questionSets',
  Session: 'sessions',
};

const BUILTIN = new Set(['id', 'ref_id', 'created_date', 'updated_date', 'created_by_id']);

function toAppItem(rec) {
  if (!rec) return null;
  const item = { id: rec.ref_id };
  for (const k of Object.keys(rec)) {
    if (!BUILTIN.has(k)) item[k] = rec[k];
  }
  return item;
}

const stores = {};

function getStore(name) {
  if (stores[name]) return stores[name];
  const entity = base44.entities[name];
  const localKey = LOCAL_KEY[name];
  let state = { items: [], ready: false };
  let refToServer = new Map(); // app id -> server id
  const tombstones = new Set(); // app ids removed before their create resolved
  const listeners = new Set();
  let subbed = false;
  let loading = false;

  const emit = () => { for (const l of listeners) l(state); };
  const setState = (patch) => { state = { ...state, ...patch }; emit(); };
  const indexRecs = (recs) => {
    refToServer = new Map(recs.map((r) => [r.ref_id, r.id]));
    return recs.map(toAppItem);
  };

  async function load() {
    const recs = await entity.list('-created_date', 500);
    setState({ items: indexRecs(recs), ready: true });
    return recs;
  }

  function subscribe() {
    if (subbed) return;
    subbed = true;
    try {
      entity.subscribe((event) => {
        const { type, data } = event || {};
        const appItem = toAppItem(data);
        if (type === 'delete') {
          let appId = appItem?.id;
          if (!appId) {
            for (const [a, s] of refToServer) if (s === event.id) { appId = a; break; }
          }
          if (!appId) return;
          refToServer.delete(appId);
          setState({ items: state.items.filter((i) => i.id !== appId) });
          return;
        }
        if (!appItem) return;
        if (data?.id && appItem.id) refToServer.set(appItem.id, data.id);
        const exists = state.items.some((i) => i.id === appItem.id);
        if (type === 'create') {
          if (exists) return; // optimistic item already present; keep local edits
          if (tombstones.has(appItem.id)) { tombstones.delete(appItem.id); return; }
          setState({ items: [...state.items, appItem] });
        } else {
          // update
          setState({ items: exists ? state.items.map((i) => (i.id === appItem.id ? appItem : i)) : [...state.items, appItem] });
        }
      });
    } catch {
      /* realtime unsupported — collection still works via list/CRUD */
    }
  }

  async function applyChanges(next) {
    const cur = state.items;
    const curMap = new Map(cur.map((i) => [i.id, i]));
    const nextMap = new Map(next.map((i) => [i.id, i]));

    const toCreate = next.filter((i) => !curMap.has(i.id));
    const toUpdate = next.filter((i) => {
      const prev = curMap.get(i.id);
      return prev && JSON.stringify(prev) !== JSON.stringify(i);
    });
    const toDelete = cur.filter((i) => !nextMap.has(i.id));

    // record meaningful record changes for the version history
    const logEntries = [];
    toCreate.forEach((i) => logEntries.push({ entity: name, op: 'create', ref: i.id, title: recordTitle(i) }));
    toUpdate.forEach((i) => {
      const prev = curMap.get(i.id);
      const changed = diffFields(prev, i);
      if (changed.length && changed.every((k) => k === 'liveState')) return; // skip ephemeral live-state churn
      logEntries.push({ entity: name, op: 'update', ref: i.id, title: recordTitle(i), changed });
    });
    toDelete.forEach((i) => logEntries.push({ entity: name, op: 'delete', ref: i.id, title: recordTitle(i) }));
    if (logEntries.length) logVersionEntries(logEntries);

    // optimistic local update
    setState({ items: next });

    // mark tombstones for removes of not-yet-created items
    toDelete.forEach((i) => { if (!refToServer.get(i.id)) tombstones.add(i.id); });

    try {
      if (toDelete.length) {
        await Promise.all(
          toDelete.map((i) => {
            const sid = refToServer.get(i.id);
            return sid ? entity.delete(sid) : null;
          }).filter(Boolean)
        );
      }
      if (toUpdate.length) {
        const payload = toUpdate.map((i) => {
          const { id, ...rest } = i;
          const sid = refToServer.get(id);
          return sid ? { id: sid, ...rest } : null;
        }).filter(Boolean);
        if (payload.length) await entity.bulkUpdate(payload);
      }
      if (toCreate.length) {
        // skip creates for items already removed before the create resolved
        const wanted = toCreate.filter((i) => state.items.some((s) => s.id === i.id));
        if (wanted.length) {
          const payload = wanted.map((i) => {
            const { id, ...rest } = i;
            return { ref_id: id, ...rest };
          });
          const created = await entity.bulkCreate(payload);
          if (Array.isArray(created)) {
            created.forEach((r) => { if (r?.ref_id && r?.id) refToServer.set(r.ref_id, r.id); });
          }
        }
      }
    } catch {
      // reconcile from server on any failure
      load();
    }
  }

  stores[name] = {
    localKey,
    getState: () => state,
    listen(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    ensure: async () => {
      if (state.ready || loading) return;
      loading = true;
      try { await load(); } finally { loading = false; }
    },
    prime(recs) { if (!state.ready) setState({ items: indexRecs(recs), ready: true }); },
    subscribe,
    setItems: (nextOrFn) => {
      const next = typeof nextOrFn === 'function' ? nextOrFn(state.items) : nextOrFn;
      if (JSON.stringify(next) === JSON.stringify(state.items)) return;
      applyChanges(next);
    },
  };
  return stores[name];
}

export function useSyncedCollection(name, defaultValue = []) {
  const store = getStore(name);
  const [snap, setSnap] = useState(store.getState());
  useEffect(() => {
    const unsub = store.listen(setSnap);
    store.ensure();
    store.subscribe();
    return unsub;
  }, [name]);
  const setItems = useCallback((next) => store.setItems(next), [name]);
  return [snap.ready ? snap.items : defaultValue, setItems, snap.ready];
}

export function getSnapshot(name) {
  return getStore(name).getState().items;
}

// ── Bootstrap: ensure cloud has data (migrate localStorage up, else seed defaults) ──

function seedDefaultSets() {
  const qItems = getStore('Question').getState().items;
  if (!qItems.length) return [];
  return [
    { id: uid(), name: 'Module 1 Review', questionIds: qItems.slice(0, 3).map((q) => q.id), createdAt: new Date().toISOString() },
    { id: uid(), name: 'Final Drill', questionIds: qItems.slice(2).map((q) => q.id), createdAt: new Date().toISOString() },
  ];
}

async function ensureCollection(name, seedFn) {
  const entity = base44.entities[name];
  const localKey = LOCAL_KEY[name];
  let recs = [];
  try { recs = await entity.list('-created_date', 500); } catch { recs = []; }

  if (recs.length) {
    getStore(name).prime(recs);
    return;
  }

  // empty cloud → migrate local data, else seed defaults
  const local = loadData(localKey, null);
  let payload = local && local.length ? local : (seedFn ? seedFn() : []);
  if (payload.length) {
    const createPayload = payload.map(({ id, ...rest }) => ({ ref_id: id || uid(), ...rest }));
    try { await entity.bulkCreate(createPayload); } catch { /* ignore */ }
    try { recs = await entity.list('-created_date', 500); } catch { recs = []; }
  }
  getStore(name).prime(recs);
}

export async function bootstrapCloud() {
  try {
    await ensureCollection('Trainer', () => DEFAULT_TRAINERS.map((nm) => ({ id: uid(), name: nm, createdAt: new Date().toISOString() })));
    await ensureCollection('Question', () => DEFAULT_QUESTIONS.map((q) => ({ ...q, id: q.id || uid() })));
    await ensureCollection('QuestionSet', seedDefaultSets);
    await ensureCollection('Session', () => []);
  } catch {
    /* non-fatal — pages will retry via ensure() */
  }
}