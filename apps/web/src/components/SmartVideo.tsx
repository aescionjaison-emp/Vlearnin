"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media-idb";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 1.75, 2];

export function SmartVideo({
  src,
  className = "w-full rounded-lg border border-[#E1E6EC] bg-black",
  strictMode = false,
  initialTimeSeconds = 0,
  onProgressSave,
  onVideoEnded,
}: {
  src?: string | null;
  className?: string;
  strictMode?: boolean;
  initialTimeSeconds?: number;
  onProgressSave?: (seconds: number) => void;
  onVideoEnded?: () => void;
}) {
  const [resolved, setResolved] = useState<string>("");
  const [missing, setMissing] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxWatchedRef = useRef<number>(initialTimeSeconds || 0);
  const lastSavedRef = useRef<number>(initialTimeSeconds || 0);
  const wasFullscreenRef = useRef<boolean>(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState("");

  useEffect(() => {
    let active = true;
    let revokeUrl = "";
    setMissing(false);
    maxWatchedRef.current = initialTimeSeconds || 0;
    lastSavedRef.current = initialTimeSeconds || 0;
    setCurrentTime(initialTimeSeconds || 0);
    setDuration(0);
    setPlaying(false);
    setFullscreenNotice("");

    if (!src) {
      setResolved("");
      return;
    }

    resolveMediaUrl(src).then(({ url, revoke }) => {
      if (!active) {
        if (revoke && url) URL.revokeObjectURL(url);
        return;
      }
      if (!url) {
        setMissing(true);
        setResolved("");
      } else {
        if (revoke) revokeUrl = url;
        setResolved(url);
      }
    });

    return () => {
      active = false;
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [src]);

  useEffect(() => {
    if (!strictMode) return;
    const onFsChange = () => {
      const container = containerRef.current;
      const video = videoRef.current;
      const nowFs = Boolean(container && document.fullscreenElement === container);
      setIsFullscreen(nowFs);
      if (nowFs) {
        wasFullscreenRef.current = true;
        setFullscreenNotice("");
      } else if (wasFullscreenRef.current) {
        wasFullscreenRef.current = false;
        if (video && !video.paused && !video.ended) {
          video.pause();
          setPlaying(false);
          setFullscreenNotice("Fullscreen exited — video paused. Click Play to resume in fullscreen.");
        }
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, [strictMode]);

  const handleStrictPlayToggle = async () => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      setFullscreenNotice("");
      if (container && document.fullscreenElement !== container && container.requestFullscreen) {
        try {
          await container.requestFullscreen();
          wasFullscreenRef.current = true;
        } catch {
          // Fullscreen may be blocked in non-interactive headless environments
        }
      }
      video.playbackRate = speed;
      try {
        await video.play();
        setPlaying(true);
      } catch {
        // ignore play interruption
      }
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  if (!src || missing) {
    return (
      <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#B45309]">
        Video file not available in this browser session. Re-upload or paste a video URL.
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E1E6EC] text-[11px] text-[#526477]">
        Loading video preview...
      </div>
    );
  }

  if (!strictMode) {
    return (
      <video
        key={resolved}
        controls
        playsInline
        preload="metadata"
        className={className}
        src={resolved}
      />
    );
  }

  const pct = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (["ArrowRight", "ArrowLeft", "l", "j", "L", "J"].includes(e.key)) {
          e.preventDefault();
        }
      }}
      className="relative bg-black flex flex-col justify-between select-none"
    >
      <video
        ref={videoRef}
        key={resolved}
        playsInline
        preload="metadata"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate"
        onContextMenu={(e) => e.preventDefault()}
        className={`${className} w-full ${isFullscreen ? "h-[calc(100vh-56px)] object-contain" : ""}`}
        src={resolved}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          setDuration(v.duration || 0);
          v.playbackRate = speed;
          if (initialTimeSeconds > 0 && initialTimeSeconds < (v.duration || 0) - 2) {
            maxWatchedRef.current = initialTimeSeconds;
            v.currentTime = initialTimeSeconds;
            setCurrentTime(initialTimeSeconds);
          }
        }}
        onPlay={(e) => {
          const v = e.currentTarget;
          if (v.currentTime > maxWatchedRef.current + 1.5) {
            v.currentTime = maxWatchedRef.current;
          }
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (!v.seeking && v.currentTime <= maxWatchedRef.current + 1.5) {
            maxWatchedRef.current = Math.max(maxWatchedRef.current, v.currentTime);
          } else if (v.currentTime > maxWatchedRef.current + 1.5) {
            v.currentTime = maxWatchedRef.current;
            return;
          }
          setCurrentTime(v.currentTime);
          if (onProgressSave && Math.abs(v.currentTime - lastSavedRef.current) >= 5) {
            lastSavedRef.current = v.currentTime;
            onProgressSave(Math.floor(v.currentTime));
          }
        }}
        onSeeking={(e) => {
          const v = e.currentTarget;
          if (v.currentTime > maxWatchedRef.current + 0.5) {
            v.currentTime = maxWatchedRef.current;
          }
        }}
        onEnded={() => {
          setPlaying(false);
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          onVideoEnded?.();
        }}
      />

      {fullscreenNotice && (
        <div className="px-4 py-2 bg-[#FFFBEB] text-[#B45309] text-xs font-semibold text-center border-t border-[#FDE68A]">
          {fullscreenNotice}
        </div>
      )}

      {/* Strict Non-Skippable Control Bar */}
      <div className="bg-[#10264A] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleStrictPlayToggle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C49A59] text-[#10264A] text-xs font-bold cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? "Pause" : "Play Fullscreen"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = !muted;
              setMuted(nextMuted);
              if (videoRef.current) videoRef.current.muted = nextMuted;
            }}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            title={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <span className="text-[11px] font-mono text-white/80">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        {/* Read-only Progress Track (No Seeking Forward) */}
        <div className="flex-1 min-w-[120px] h-2 bg-white/15 rounded-full overflow-hidden pointer-events-none">
          <div
            className="h-full bg-[#C49A59] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white/10 rounded-lg p-0.5">
            {SPEED_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSpeedChange(s)}
                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  speed === s
                    ? "bg-[#C49A59] text-[#10264A]"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              } else {
                containerRef.current?.requestFullscreen().catch(() => {});
              }
            }}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
