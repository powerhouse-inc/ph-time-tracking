import { useEffect, useState } from "react";

/** The present, renewed every so many milliseconds; it stands still while nothing needs it or sees it. */
export function useNow(every: number, needed = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!needed) return;
    const tick = () => {
      if (!document.hidden) setNow(Date.now());
    };
    tick();
    const timer = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [every, needed]);
  return now;
}
