import { useEffect, useState } from 'react';

/**
 * Current time, refreshed on an interval. Screens that compare due times or
 * cross midnight use this so "overdue" and "today" stay honest while open.
 */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
