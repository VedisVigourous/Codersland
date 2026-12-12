"use client";

import React, { useEffect } from "react";
import { X, Shield, Cloud, Globe, Network, Clock, Award, CheckCircle2, Sparkles, BookOpen } from "lucide-react";
import ClubEmblem from "./ClubEmblem";
import { sounds } from "@/lib/sounds";

export type RoundKey = "round1" | "round2";

interface RoundDetailsModalProps {
  round: RoundKey | null;
  onClose: () => void;
}

const ROUND1_DOMAINS = [
  { name: "Cybersecurity", icon: Shield },
  { name: "Cloud", icon: Cloud },
  { name: "Web Development", icon: Globe },
  { name: "Networking", icon: Network },
];

export default function RoundDetailsModal({ round, onClose }: RoundDetailsModalProps) {
  useEffect(() => {
    if (!round) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sounds.playCardClick();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [round, onClose]);

  if (!round) return null;

  const isRound1 = round === "round1";

  const handleClose = () => {
    sounds.playCardClick();
    onClose();
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto overscroll-contain"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="round-modal-title"
    >
      <div
        className="w-full max-w-3xl bg-[#110a0d] border border-[#ff113a]/40 rounded-2xl shadow-[0_0_60px_rgba(255,17,58,0.22)] overflow-hidden text-stone-100 my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-[#1f0b12] via-[#170b10] to-[#12090d] border-b border-red-900/40 shrink-0">
          <div className="flex items-center gap-3">
            <ClubEmblem size={30} />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-red-400">
                {isRound1 ? "Round I · 14 Dec · 1:30 PM · ♠" : "Round 2 · 15 Dec · After College · ♥"}
              </div>
              <h2 id="round-modal-title" className="font-sheepman text-2xl sm:text-3xl font-black tracking-wide text-white uppercase leading-none mt-0.5">
                {isRound1 ? "FOURFOLD" : "GAMBiT"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close round details"
            className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-red-950/60 border border-transparent hover:border-red-800/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm leading-relaxed">
          {isRound1 ? (
            <>
              {/* Tagline & 4 Domains */}
              <div className="rounded-xl bg-[#1a0f14] border border-red-900/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className="text-stone-300 text-xs sm:text-sm">
                    Four technical domain-based challenges paired with a team-wide debugging sheet.{" "}
                    <span className="text-red-400 font-semibold">Only the top 7 teams will qualify for Round 2.</span>
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-950/70 border border-red-800/60 text-red-200 shrink-0">
                    <Clock className="w-3 h-3 text-red-400" />
                    14 Dec · 1:30 PM
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ROUND1_DOMAINS.map(({ name, icon: Icon }, idx) => (
                    <div
                      key={name}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#120a0d] border border-stone-800/90 text-stone-200 text-xs font-medium"
                    >
                      <Icon className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      <span className="truncate">
                        {idx + 1}. {name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Challenge A & Challenge B */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Challenge A
                    </div>
                    <h3 className="font-sheepman text-lg text-white uppercase tracking-wide mb-2.5">
                      The Domain Quiz
                    </h3>
                    <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                      <li>Four technical domain-based website quizzes (MCQ).</li>
                      <li>One designated member takes the active quiz.</li>
                      <li>The remaining three members solve a common debugging sheet.</li>
                      <li>Members rotate after every level.</li>
                    </ul>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-stone-800/80 text-[11px] font-mono uppercase tracking-wider text-red-400">
                    Four Levels. One Team. One Score.
                  </div>
                </div>

                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      Challenge B
                    </div>
                    <h3 className="font-sheepman text-lg text-white uppercase tracking-wide mb-2.5">
                      The Debugging Sheet
                    </h3>
                    <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                      <li>Three members work together at a time.</li>
                      <li>All members solve the same debugging sheet.</li>
                      <li>Work continues alongside all four quiz levels.</li>
                      <li>Submit the sheet only once, at the end of Round 1.</li>
                    </ul>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-stone-800/80 text-[11px] font-mono uppercase tracking-wider text-red-400">
                    Think Together. Debug Together.
                  </div>
                </div>
              </div>

              {/* Rules & Scoring */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4">
                  <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Rules
                  </div>
                  <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                    <li>Four registered members per team.</li>
                    <li>Switch the domain representative after every level, according to individual strengths.</li>
                    <li>At least one fully charged laptop per team.</li>
                    <li>Stable internet connection required.</li>
                  </ul>
                </div>

                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-2">
                      <Award className="w-3.5 h-3.5" />
                      Scoring
                    </div>
                    <p className="text-stone-300 text-xs sm:text-[13px] mb-2">
                      The final Round 1 score will combine:
                    </p>
                    <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                      <li>Performance across all four domain quizzes.</li>
                      <li>Accuracy of the submitted debugging sheet.</li>
                    </ul>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-stone-800/80 text-[11px] font-mono uppercase tracking-wider text-red-400">
                    Four Levels. Two Challenges. One Team Score.
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Format Breakdown Banner */}
              <div className="rounded-xl bg-[#1a0f14] border border-red-900/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono uppercase tracking-wider text-red-400">
                    The Game: Think Fast. Pitch Smart.
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800 p-2.5">
                    <div className="text-base sm:text-lg font-sheepman text-white">10 MIN</div>
                    <div className="text-[11px] text-stone-400">Preparation</div>
                  </div>
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800 p-2.5">
                    <div className="text-base sm:text-lg font-sheepman text-white">5 MIN</div>
                    <div className="text-[11px] text-stone-400">Live Pitch</div>
                  </div>
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800 p-2.5">
                    <div className="text-base sm:text-lg font-sheepman text-white">5 MIN</div>
                    <div className="text-[11px] text-stone-400">Judges&apos; Q&amp;A</div>
                  </div>
                </div>
              </div>

              {/* Challenge & Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4">
                  <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Challenge
                  </div>
                  <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                    <li>Receive a surprise topic / product name on the spot.</li>
                    <li>Get 10 minutes to prepare your ideas with your team.</li>
                    <li>Deliver an impromptu pitch in 5 minutes.</li>
                    <li>Face a 5-minute Q&amp;A session with the judges.</li>
                    <li>Impress the judges with creativity, clarity, and confidence.</li>
                  </ul>
                </div>

                <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-2">
                      <Clock className="w-3.5 h-3.5" />
                      Rules
                    </div>
                    <ul className="space-y-1.5 text-stone-300 text-xs sm:text-[13px] list-disc pl-4">
                      <li>Each team receives a surprise topic.</li>
                      <li>10 minutes for preparation.</li>
                      <li>5 minutes for the pitch.</li>
                      <li>5 minutes for Q&amp;A.</li>
                      <li>All members must be ready to participate.</li>
                      <li>Strict adherence to time limits is mandatory.</li>
                    </ul>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-stone-800/80 text-[11px] font-mono uppercase tracking-wider text-stone-300">
                    Each qualifying team may bring up to{" "}
                    <span className="text-red-400 font-semibold">5 audience members</span> to watch Round 2.
                  </div>
                </div>
              </div>

              {/* Scoring Criteria */}
              <div className="rounded-xl bg-[#160d11] border border-stone-800 p-4">
                <div className="flex items-center gap-2 text-red-400 font-mono text-xs uppercase tracking-wider mb-3">
                  <Award className="w-3.5 h-3.5" />
                  Scoring Criteria
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-[13px]">
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800/80 p-3">
                    <div className="font-semibold text-red-300 mb-1">1. Content &amp; Relevance</div>
                    <p className="text-stone-300">Topic understanding; clarity and relevance of ideas.</p>
                  </div>
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800/80 p-3">
                    <div className="font-semibold text-red-300 mb-1">2. Creativity &amp; Innovation</div>
                    <p className="text-stone-300">Originality of approach; uniqueness of solutions.</p>
                  </div>
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800/80 p-3">
                    <div className="font-semibold text-red-300 mb-1">3. Presentation &amp; Communication</div>
                    <p className="text-stone-300">Confidence and delivery.</p>
                  </div>
                  <div className="rounded-lg bg-[#120a0d] border border-stone-800/80 p-3">
                    <div className="font-semibold text-red-300 mb-1">4. Q&amp;A Performance</div>
                    <p className="text-stone-300">Ability to justify ideas.</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
