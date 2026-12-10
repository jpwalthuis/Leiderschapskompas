"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Measures the response time of one question.
 * The clock starts only after two animation frames, so when the question is really on screen.
 * With a time limit the clock calls `onTimeOut`; whichever comes first, answer or time-out, wins.
 */
export function useClock(limitMs: number | null, onTimeOut: (interrupted: boolean) => void) {
  const start = useRef<number | null>(null);
  const done = useRef(false);
  const interrupted = useRef(false);
  const [running, setRunning] = useState(false);
  const timeOutRef = useRef(onTimeOut);

  useEffect(() => {
    timeOutRef.current = onTimeOut;
  }, [onTimeOut]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => {
        start.current = performance.now();
        setRunning(true);
        if (limitMs !== null) {
          timer = setTimeout(() => {
            if (done.current) return;
            done.current = true;
            timeOutRef.current(interrupted.current);
          }, limitMs);
        }
      });
    });
    const visibility = () => {
      if (document.visibilityState === "hidden") interrupted.current = true;
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [limitMs]);

  /** Stops the clock and returns the response time, or null if the time-out already fired or the clock was not yet running. */
  const stop = useCallback((): { ms: number; interrupted: boolean } | null => {
    if (done.current || start.current === null) return null;
    done.current = true;
    return { ms: performance.now() - start.current, interrupted: interrupted.current };
  }, []);

  return { running, stop };
}
