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
  const expiredFiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredFiredRef.current = false;
    setRemainingSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!running || remainingSeconds <= 0) return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [running, remainingSeconds <= 0]);

  useEffect(() => {
    if (running && remainingSeconds === 0 && !expiredFiredRef.current) {
      expiredFiredRef.current = true;
      onExpireRef.current?.();
    }
  }, [running, remainingSeconds]);

  return {
    remainingSeconds,
    elapsedSeconds,
    resetTimer: (newSeconds: number) => {
      expiredFiredRef.current = false;
      setRemainingSeconds(newSeconds);
    },
  };
}
