import { useEffect, useRef } from 'react';

const BLOCKED_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];

export function useHotkeys(handlers, enabled) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    if (!enabled) return;

    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (BLOCKED_TAGS.includes(tag) || e.target?.isContentEditable) return;
      const key = e.key.toLowerCase();
      const handler = ref.current[key];
      if (handler) {
        e.preventDefault();
        handler();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}