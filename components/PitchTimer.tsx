"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Square, RotateCcw, Maximize2, Minimize2, Plus, Minus, Volume2 } from "lucide-react";
import ClubEmblem from "./ClubEmblem";
import { sounds } from "@/lib/sounds";

interface Preset {
  id: string;
  label: string;
  seconds: number;
}

const PRESETS: Preset[] = [
  { id: "prep", label: "PREP", seconds: 5 * 60 },
  { id: "pitch", label: "PITCH", seconds: 5 * 60 },
  { id: "qa", label: "Q&A", seconds: 5 * 60 },
];

function FlipDigit({
  digit,
  isFullscreen,
  isUrgent,
  isFinished,
}: {
  digit: string;
  isFullscreen: boolean;
  isUrgent: boolean;
  isFinished: boolean;
}) {
  const sizeClasses = isFullscreen
    ? "w-20 h-28 sm:w-32 sm:h-44 md:w-40 md:h-56 text-6xl sm:text-8xl md:text-[8.5rem]"
    : "w-14 h-20 sm:w-20 sm:h-28 text-4xl sm:text-6xl";

  const borderClasses = isFinished
    ? "border-[#ff113a] shadow-[0_0_45px_rgba(255,17,58,0.45)]"
    : isUrgent
    ? "border-amber-500/80 shadow-[0_0_30px_rgba(245,158,11,0.3)]"
    : "border-red-900/60 shadow-[0_14px_35px_rgba(0,0,0,0.85)]";

  const textColor = isFinished
    ? "text-[#ff113a]"
    : isUrgent
    ? "text-amber-300"
    : "text-stone-100";

  return (
    <div
      className={`relative ${sizeClasses} rounded-xl sm:rounded-2xl border-2 ${borderClasses} bg-[#140b0f] overflow-hidden select-none flex items-center justify-center transition-colors`}
      style={{ perspective: 900 }}
    >
      {/* Top & Bottom split-flap surfaces */}
      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#211118] to-[#170c11] pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-[#12090d] to-[#1a0d13] pointer-events-none" />

      {/* Animated Digit */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          initial={{ rotateX: -75, opacity: 0.35, y: -6 }}
          animate={{ rotateX: 0, opacity: 1, y: 0 }}
          exit={{ rotateX: 75, opacity: 0.25, y: 6 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className={`relative z-10 font-mono font-black leading-none tracking-tight ${textColor}`}
          style={{ transformOrigin: "center center" }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>

      {/* Center Hinge Seam & Rivets */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-black/90 shadow-[0_1px_0_rgba(255,255,255,0.06)] z-20 pointer-events-none" />
      <div className="absolute left-1 top-1/2 -translate-y-1/2 w-1.5 h-2.5 rounded-sm bg-zinc-800/90 z-20 pointer-events-none" />
      <div className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-2.5 rounded-sm bg-zinc-800/90 z-20 pointer-events-none" />
    </div>
  );
}

export default function PitchTimer() {
  const [activePreset, setActivePreset] = useState<Preset>(PRESETS[1]); // Default: PITCH 5:00
  const [durationSeconds, setDurationSeconds] = useState(5 * 60);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          sounds.unlock();
          sounds.playTimerChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  // Fullscreen state sync
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);
      setControlsVisible(true);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Auto-hide controls in fullscreen after 2s of cursor inactivity
  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (!isFullscreen) {
      setControlsVisible(true);
      return;
    }
    setControlsVisible(true);
    hideTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
    }, 2000);
  }, [isFullscreen]);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isFullscreen, scheduleHideControls]);

  const toggleFullscreen = async () => {
    sounds.unlock();
    sounds.playCardClick();
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else if (containerRef.current) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser
    }
  };

  const handleSelectPreset = (preset: Preset) => {
    sounds.unlock();
    sounds.stopTimerChime();
    sounds.playCardClick();
    setIsRunning(false);
    setActivePreset(preset);
    setDurationSeconds(preset.seconds);
    setSecondsLeft(preset.seconds);
  };

  const handleStartPause = () => {
    sounds.unlock();
    if (isRunning) {
      setIsRunning(false);
      sounds.playTimerChime();
    } else {
      sounds.stopTimerChime();
      sounds.playCardClick();
      if (secondsLeft === 0) {
        setSecondsLeft(durationSeconds);
      }
      setIsRunning(true);
    }
  };

  const handleStop = () => {
    sounds.unlock();
    setIsRunning(false);
    sounds.playTimerChime();
    setSecondsLeft(durationSeconds);
  };

  const handleReset = () => {
    sounds.unlock();
    sounds.stopTimerChime();
    sounds.playCardClick();
    setIsRunning(false);
    setSecondsLeft(durationSeconds);
  };

  const adjustMinutes = (deltaMinutes: number) => {
    sounds.unlock();
    sounds.playCardClick();
    setIsRunning(false);
    const next = Math.max(60, Math.min(59 * 60, durationSeconds + deltaMinutes * 60));
    setDurationSeconds(next);
    setSecondsLeft(next);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isUrgent = secondsLeft > 0 && secondsLeft <= 30;
  const isFinished = secondsLeft === 0;

  const showControls = !isFullscreen || controlsVisible;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseDown={scheduleHideControls}
      onTouchStart={scheduleHideControls}
      onKeyDown={scheduleHideControls}
      className={`relative flex flex-col items-center justify-between rounded-xl border border-zinc-800 bg-[#080406] overflow-hidden transition-all ${
        isFullscreen
          ? `fixed inset-0 w-screen h-screen rounded-none border-0 p-6 sm:p-10 ${
              showControls ? "cursor-default" : "cursor-none"
            }`
          : "flex-1 min-h-[380px] p-5 sm:p-6"
      }`}
    >
      {/* Subtle Borderland radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isFinished
            ? "radial-gradient(circle at center, rgba(255,17,58,0.22) 0%, rgba(8,4,6,0) 65%)"
            : "radial-gradient(circle at center, rgba(127,29,29,0.16) 0%, rgba(8,4,6,0) 65%)",
        }}
      />

      {/* Top Bar (auto-hides in fullscreen) */}
      <div
        className={`relative z-10 w-full flex flex-wrap items-center justify-between gap-3 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <ClubEmblem size={isFullscreen ? 28 : 22} />
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-red-400">
              Round 2 · GAMBiT · Clockmaster
            </div>
            <div className="font-sheepman text-base sm:text-lg text-white uppercase tracking-wider">
              {activePreset.label} PHASE
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sounds.unlock();
              sounds.playTimerChime();
            }}
            title="Test Chime"
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-700 text-xs font-mono text-zinc-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-red-400" />
            <span className="hidden sm:inline">CHIME</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-700 text-xs font-mono text-zinc-200 hover:text-white hover:border-[#ff113a] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-red-400" />
                <span>EXIT FULLSCREEN</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-red-400" />
                <span>FULLSCREEN</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Centerpiece Flip Clock (ALWAYS visible) */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-4">
        <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
          <FlipDigit digit={mins[0]} isFullscreen={isFullscreen} isUrgent={isUrgent} isFinished={isFinished} />
          <FlipDigit digit={mins[1]} isFullscreen={isFullscreen} isUrgent={isUrgent} isFinished={isFinished} />

          {/* Colon */}
          <div className="flex flex-col gap-2 sm:gap-4 px-0.5 sm:px-1.5">
            <span
              className={`${isFullscreen ? "w-3 h-3 sm:w-4 sm:h-4" : "w-2 h-2 sm:w-2.5 sm:h-2.5"} rounded-full ${
                isFinished ? "bg-[#ff113a] animate-ping" : isRunning ? "bg-[#ff113a] animate-pulse" : "bg-red-700"
              }`}
            />
            <span
              className={`${isFullscreen ? "w-3 h-3 sm:w-4 sm:h-4" : "w-2 h-2 sm:w-2.5 sm:h-2.5"} rounded-full ${
                isFinished ? "bg-[#ff113a] animate-ping" : isRunning ? "bg-[#ff113a] animate-pulse" : "bg-red-700"
              }`}
            />
          </div>

          <FlipDigit digit={secs[0]} isFullscreen={isFullscreen} isUrgent={isUrgent} isFinished={isFinished} />
          <FlipDigit digit={secs[1]} isFullscreen={isFullscreen} isUrgent={isUrgent} isFinished={isFinished} />
        </div>

        {isFinished && (
          <div className="mt-4 px-4 py-1 rounded-full bg-red-950/80 border border-[#ff113a] text-[#ff113a] font-mono text-xs sm:text-sm uppercase tracking-[0.25em] font-bold animate-pulse">
            Time&apos;s Up
          </div>
        )}
      </div>

      {/* Bottom Controls (auto-hides in fullscreen) */}
      <div
        className={`relative z-10 w-full flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-900 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Phase Presets & +/- 1m */}
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                activePreset.id === preset.id
                  ? "bg-red-950/80 border border-[#ff113a] text-white font-bold"
                  : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {preset.label} · 5m
            </button>
          ))}

          <div className="inline-flex items-center rounded-lg bg-zinc-900 border border-zinc-800 ml-1">
            <button
              type="button"
              onClick={() => adjustMinutes(-1)}
              aria-label="Subtract 1 minute"
              className="px-2 py-1.5 text-zinc-400 hover:text-white cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono text-zinc-300">
              {Math.floor(durationSeconds / 60)}m
            </span>
            <button
              type="button"
              onClick={() => adjustMinutes(1)}
              aria-label="Add 1 minute"
              className="px-2 py-1.5 text-zinc-400 hover:text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleStartPause}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              isRunning
                ? "bg-amber-500/20 border border-amber-500 text-amber-200 hover:bg-amber-500/30"
                : "bg-[#ff113a] hover:bg-[#e00e33] text-white shadow-[0_0_20px_rgba(255,17,58,0.35)]"
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>{secondsLeft < durationSeconds && secondsLeft > 0 ? "RESUME" : "START"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStop}
            className="px-3.5 py-2 rounded-lg bg-zinc-900 border border-red-800/70 hover:border-[#ff113a] text-xs font-mono text-red-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
            <span>STOP</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset Timer"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
