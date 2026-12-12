"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Search,
  Crown,
  Shield,
  Cloud,
  Globe,
  Network,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  RotateCcw,
  Calendar,
  Ticket,
  Download,
} from "lucide-react";
import ClubEmblem from "./ClubEmblem";
import VisaPasscardView from "./VisaPasscardView";
import { sounds } from "@/lib/sounds";
import { formatIndianPhone } from "@/lib/phone";

interface LookupMember {
  name: string;
  email: string;
  phone?: string;
  isLeader: boolean;
  domain: "Web Development" | "Cybersecurity" | "Cloud" | "Networking";
}

interface LookupTeamResult {
  teamId: string;
  passcode?: string;
  teamName: string;
  clubName: string;
  status?: string;
  visaDays?: number;
  registeredAt?: string;
  members: LookupMember[];
  domainMap: {
    webDev: string;
    cybersecurity: string;
    cloud: string;
    networking: string;
  };
}

interface RegistrationLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DOMAIN_ICONS: Record<LookupMember["domain"], React.ComponentType<{ className?: string }>> = {
  Cybersecurity: Shield,
  Cloud: Cloud,
  "Web Development": Globe,
  Networking: Network,
};

export default function RegistrationLookupModal({ isOpen, onClose }: RegistrationLookupModalProps) {
  const [regIdInput, setRegIdInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [team, setTeam] = useState<LookupTeamResult | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sounds.playCardClick();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    sounds.playCardClick();
    setShowCard(false);
    onClose();
  };

  const handleReset = () => {
    sounds.playCardClick();
    setTeam(null);
    setShowCard(false);
    setError(null);
    setCopied(false);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = regIdInput.trim().toUpperCase();
    if (!cleanId) {
      sounds.playLaserZap();
      setError("Please enter your Registration ID (e.g. CL-2026-A7F2).");
      return;
    }

    sounds.playCardClick();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/teams?teamId=${encodeURIComponent(cleanId)}`);
      const data = await res.json();

      if (!res.ok || !data.authenticated) {
        sounds.playLaserZap();
        setError(data.error || `No squad found for Registration ID "${cleanId}".`);
        setTeam(null);
        return;
      }

      sounds.playVisaGranted();
      setTeam(data);
    } catch {
      sounds.playLaserZap();
      setError("Unable to reach the arena registry right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (!team) return;
    sounds.playCardClick();
    const leader = team.members.find((m) => m.isLeader);
    const lines = [
      `CODERLANDS 2026 — SQUAD DOSSIER`,
      `Registration ID: ${team.teamId}`,
      `Team: ${team.teamName} (${team.clubName})`,
      `Team Lead: ${leader ? `${leader.name} (${leader.domain})` : "N/A"}`,
      `Members:`,
      ...team.members.map(
        (m) => ` - ${m.name}${m.isLeader ? " [LEAD]" : ""} · ${m.domain} · ${m.email}${m.phone ? ` · ${formatIndianPhone(m.phone)}` : ""}`
      ),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const leader = team?.members.find((m) => m.isLeader) || team?.members[0];
  const formattedDate = team?.registeredAt
    ? new Date(team.registeredAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto overscroll-contain"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lookup-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-[#110a0d] border border-[#ff113a]/40 rounded-2xl shadow-[0_0_60px_rgba(255,17,58,0.22)] overflow-hidden text-stone-100 my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-[#1f0b12] via-[#170b10] to-[#12090d] border-b border-red-900/40 shrink-0">
          <div className="flex items-center gap-3">
            <ClubEmblem size={30} />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-red-400">
                Player Verification Portal
              </div>
              <h2
                id="lookup-modal-title"
                className="font-sheepman text-2xl sm:text-3xl font-black tracking-wide text-white uppercase leading-none mt-0.5"
              >
                {team ? team.teamName : "Squad Lookup"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close registration lookup"
            className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-red-950/60 border border-transparent hover:border-red-800/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {!team ? (
            <form onSubmit={handleLookup} className="space-y-4">
              <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
                Enter the <span className="text-red-400 font-semibold">Registration ID</span> issued to your squad after
                registration to view your verified team roster, designated Team Lead, and domain assignments.
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="registration-id-input"
                  className="block text-[11px] font-mono uppercase tracking-wider text-stone-400"
                >
                  Registration ID
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    ref={inputRef}
                    id="registration-id-input"
                    type="text"
                    value={regIdInput}
                    onChange={(e) => setRegIdInput(e.target.value.toUpperCase())}
                    placeholder="e.g. CL-2026-A7F2"
                    autoComplete="off"
                    className="flex-1 px-4 py-3 rounded-xl bg-[#1a0f14] border border-stone-700 focus:border-[#ff113a] text-white font-mono text-sm tracking-wider placeholder:text-stone-500 outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#ff113a] hover:bg-[#e00e33] disabled:opacity-60 text-white font-semibold text-sm transition-colors shrink-0"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Checking...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Verify Squad</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/60 border border-red-800/70 text-red-200 text-xs sm:text-sm">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </form>
          ) : showCard ? (
            <VisaPasscardView
              embedded
              registeredTeam={{
                id: team.teamId,
                passcode: team.passcode || "CODER-VISA",
                clubName: team.clubName,
                teamName: team.teamName,
                members: team.members,
                registeredAt: team.registeredAt || new Date().toISOString(),
                domainMap: team.domainMap,
              }}
              onReset={() => {
                sounds.playCardClick();
                setShowCard(false);
              }}
            />
          ) : (
            <div className="space-y-4">
              {/* Top Dossier Summary */}
              <div className="rounded-xl bg-[#1a0f14] border border-red-900/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-red-400" />
                    <span className="font-mono text-sm font-bold tracking-wider text-white">{team.teamId}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 text-[11px] font-mono uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {team.status === "VISA_GRANTED" ? `Visa Granted · ${team.visaDays || 14} Days` : team.status || "Confirmed"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-800/80 text-xs">
                  <div>
                    <div className="text-stone-400 font-mono uppercase text-[10px] tracking-wider">Club / Affiliation</div>
                    <div className="text-stone-100 font-semibold text-sm mt-0.5">{team.clubName}</div>
                  </div>
                  <div>
                    <div className="text-stone-400 font-mono uppercase text-[10px] tracking-wider">Team Lead</div>
                    <div className="text-amber-300 font-semibold text-sm mt-0.5 inline-flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 shrink-0" />
                      <span>{leader?.name || "N/A"}</span>
                      {leader?.domain && (
                        <span className="text-stone-400 font-normal text-xs">({leader.domain})</span>
                      )}
                    </div>
                  </div>
                </div>

                {formattedDate && (
                  <div className="flex items-center gap-1.5 text-[11px] text-stone-400 pt-1">
                    <Calendar className="w-3.5 h-3.5 text-stone-500" />
                    <span>Registered on {formattedDate}</span>
                  </div>
                )}
              </div>

              {/* Full Squad Roster */}
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-red-400 mb-2.5">
                  Registered Squad Roster ({team.members.length} Specialists)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {team.members.map((member, idx) => {
                    const DomainIcon = DOMAIN_ICONS[member.domain] || Shield;
                    return (
                      <div
                        key={`${member.email}-${idx}`}
                        className={`rounded-xl p-3.5 border transition-colors ${
                          member.isLeader
                            ? "bg-[#1d1016] border-amber-500/50"
                            : "bg-[#160d11] border-stone-800"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <div className="font-semibold text-white text-sm leading-tight">{member.name}</div>
                            <div className="inline-flex items-center gap-1.5 text-xs text-red-300 mt-1">
                              <DomainIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{member.domain}</span>
                            </div>
                          </div>
                          {member.isLeader && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-mono uppercase tracking-wider shrink-0">
                              <Crown className="w-3 h-3" />
                              Lead
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 pt-2 border-t border-stone-800/80 text-xs text-stone-300">
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                            <span className="truncate">{member.email}</span>
                          </div>
                          {member.phone && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                              <span>{formatIndianPhone(member.phone)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800/80">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-medium transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Lookup Another ID</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playCardClick();
                      setShowCard(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff113a] hover:bg-[#e00e33] text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Visa Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/60 text-red-100 text-xs font-medium transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied Summary</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Team Summary</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
