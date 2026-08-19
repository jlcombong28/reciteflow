import { useState, useEffect, useRef, useCallback } from 'react';

export function useTimer() {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const onExpireRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      if (onExpireRef.current) onExpireRef.current();
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [running, secondsLeft]);

  const start = useCallback((duration, onExpire) => {
    onExpireRef.current = onExpire || null;
    setSecondsLeft(duration);
    setRunning(true);
  }, []);

  const restart = useCallback((duration, onExpire) => {
    onExpireRef.current = onExpire || null;
    setSecondsLeft(duration);
    setRunning(true);
  }, []);

  const stop = useCallback(() => setRunning(false), []);

  const reset = useCallback((duration) => {
    setRunning(false);
    setSecondsLeft(duration || 0);
  }, []);

  return { secondsLeft, running, start, restart, stop, reset };
}