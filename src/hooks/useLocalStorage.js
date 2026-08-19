import { useState, useCallback } from 'react';
import { loadData, saveData } from '@/lib/storage';

export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => loadData(key, initial));

  // Persist synchronously inside the setter so the value is in localStorage
  // before any navigation that happens in the same event handler. Previously
  // persistence ran in a useEffect, which could be skipped if the component
  // unmounted (navigated away) before the effect committed the write.
  const setStored = useCallback((next) => {
    const resolved = typeof next === 'function' ? next(value) : next;
    saveData(key, resolved);
    setValue(resolved);
  }, [key, value]);

  return [value, setStored];
}