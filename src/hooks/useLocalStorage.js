import { useState, useEffect } from 'react';
import { loadData, saveData } from '@/lib/storage';

export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => loadData(key, initial));

  useEffect(() => {
    saveData(key, value);
  }, [key, value]);

  return [value, setValue];
}