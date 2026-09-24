import { useState, useEffect } from 'react';
import { getActivityLog, getVersionLog } from '@/lib/activityLog';

export function useLogs() {
  const [activity, setActivity] = useState(getActivityLog());
  const [versions, setVersions] = useState(getVersionLog());

  useEffect(() => {
    const sync = () => {
      setActivity(getActivityLog());
      setVersions(getVersionLog());
    };
    window.addEventListener('rf-logs-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('rf-logs-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { activity, versions };
}