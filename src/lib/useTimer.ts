"use client";

import { useEffect, useRef, useState } from "react";

interface UseTimerOptions {
  initialSeconds: number;
  running: boolean;
  onExpire?: () => void;
}

export function useTimer({ initialSeconds, running, onExpire }: UseTimerOptions) {
  const [remainingSeconds, setRemainingSeconds] = useState(initialSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setRemainingSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          onExpireRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running]);

  return {
    remainingSeconds,
    elapsedSeconds,
    resetTimer: (newSeconds: number) => setRemainingSeconds(newSeconds),
  };
}
