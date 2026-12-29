import { useEffect, useState } from "react";

/** The present, renewed every so many milliseconds; it stands still while nothing needs it. */
export function useNow(every: number, needed = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!needed) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, every);
    return () => clearInterval(timer);
  }, [every, needed]);
  return now;
}
