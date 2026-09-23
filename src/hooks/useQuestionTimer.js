import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Per-question countdown timer. Pass a limit in seconds (0 = disabled).
 * Resets whenever `limit` changes or `reset()` is called (e.g. navigating to a
 * new question or starting a fresh retake attempt).
 */
export function useQuestionTimer(limitSec, { onExpire, autoStart = true } = {}) {
  const [secondsLeft, setSecondsLeft] = useState(limitSec || 0);
  const [running, setRunning] = useState(autoStart && !!limitSec);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const reset = useCallback(
    (limit) => {
      const l = limit ?? limitSec;
      expiredRef.current = false;
      setSecondsLeft(l || 0);
      setRunning(autoStart && !!l);
    },
    [limitSec, autoStart]
  );

  const stop = useCallback(() => setRunning(false), []);
  const start = useCallback(() => setRunning(!!limitSec), [limitSec]);

  useEffect(() => {
    expiredRef.current = false;
    setSecondsLeft(limitSec || 0);
    setRunning(autoStart && !!limitSec);
  }, [limitSec, autoStart]);

  useEffect(() => {
    if (!running || !limitSec) return;
    if (secondsLeft <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        setRunning(false);
        onExpireRef.current?.();
      }
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, secondsLeft, limitSec]);

  return { secondsLeft, running, stop, start, reset };
}