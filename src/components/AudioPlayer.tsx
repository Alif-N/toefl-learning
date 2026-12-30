"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Lock, Pause, Play, Volume2 } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  lockSeek?: boolean;
  maxPlays?: number;
  label?: string;
}

export function AudioPlayer({
  src,
  lockSeek = false,
  maxPlays,
  label = "Listening Audio",
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlayCount(0);
    setHasError(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.load();
    }
  }, [src]);

  const limitReached = typeof maxPlays === "number" && playCount >= maxPlays && !isPlaying;

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;

    if (isPlaying) {
      if (lockSeek) return; // In strict simulation, cannot pause mid-playback
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (limitReached) return;

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setHasError(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (lockSeek || !audioRef.current) return;
    const nextTime = Number(e.target.value);
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setHasError(false);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setPlayCount((c) => c + 1);
        }}
        onError={() => {
          setIsPlaying(false);
          setHasError(true);
        }}
      />

      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <Volume2 className="h-4 w-4 text-indigo-600" />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {lockSeek && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              <Lock className="h-3 w-3" /> Mode Simulasi
            </span>
          )}
          {typeof maxPlays === "number" && (
            <span className="text-[11px] text-slate-500">
              Putar: {playCount}/{maxPlays}
            </span>
          )}
        </div>
      </div>

      {hasError ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">File audio belum tersedia ({src}).</p>
            <p className="mt-0.5 text-amber-800">
              Jalankan perintah <code className="rounded bg-amber-100 px-1 py-0.5">npm run generate:audio</code>{" "}
              untuk membuat file MP3 lokal dari skrip soal.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            disabled={limitReached || (lockSeek && isPlaying)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>

          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              disabled={lockSeek}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-75"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
