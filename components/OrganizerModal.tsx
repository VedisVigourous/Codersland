"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  Users,
  Download,
  Zap,
  X,
  Check,
  RefreshCw,
  Key,
  Lock,
  Unlock,
  LogOut,
  ClipboardCheck,
  UploadCloud,
  Search,
  FileSpreadsheet,
  Timer,
} from "lucide-react";
import ClubEmblem from "./ClubEmblem";
import PitchTimer from "./PitchTimer";
import { sounds } from "@/lib/sounds";
import { formatIndianPhone } from "@/lib/phone";
import { exportAttendanceWorkbook } from "@/lib/exportAttendance";

interface TeamSummary {
  id: string;
  passcode?: string;
  teamName: string;
  clubName: string;
  registeredAt: string;
  domainMap: {
    webDev: string;
    cybersecurity: string;
    cloud: string;
    networking: string;
  };
  members?: Array<{
    name: string;
    email: string;
    phone?: string;
    isLeader: boolean;
    domain: string;
  }>;
}

interface OrganizerModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function OrganizerModal({ isOpen = false, onClose }: OrganizerModalProps) {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [organizerIdInput, setOrganizerIdInput] = useState("");
  const [passkeyInput, setPasskeyInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Registry & Attendance Data State
  const [activeTab, setActiveTab] = useState<"registry" | "attendance" | "timer">("registry");
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean[]>>({});
  const [savedAttendance, setSavedAttendance] = useState<Record<string, boolean[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isPushingAttendance, setIsPushingAttendance] = useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);
  const [attendanceNotice, setAttendanceNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [filterQuery, setFilterQuery] = useState("");

  const buildNormalizedAttendance = (
    teamList: TeamSummary[],
    rawAttendance: Record<string, boolean[]> = {}
  ): Record<string, boolean[]> => {
    const normalized: Record<string, boolean[]> = {};
    for (const t of teamList) {
      const count = t.members?.length || 4;
      const savedRow = Array.isArray(rawAttendance[t.id]) ? rawAttendance[t.id] : [];
      normalized[t.id] = Array.from({ length: count }, (_, idx) => Boolean(savedRow[idx]));
    }
    return normalized;
  };

  const fetchTeams = async () => {
    setIsLoading(true);
    setAuthError(null);
    setAttendanceNotice(null);
    const authHeaders = {
      "X-Organizer-Id": organizerIdInput.trim(),
      "X-Organizer-Passkey": passkeyInput.trim(),
    };
    try {
      const [regRes, attRes] = await Promise.all([
        fetch("/api/register", { headers: authHeaders, cache: "no-store" }),
        fetch("/api/attendance", { headers: authHeaders, cache: "no-store" }),
      ]);

      const data = await regRes.json();
      if (!regRes.ok) {
        throw new Error(data.error || "Failed to load registered teams.");
      }

      const loadedTeams: TeamSummary[] = data.teams || [];
      setTeams(loadedTeams);

      let rawAtt: Record<string, boolean[]> = {};
      if (attRes.ok) {
        const attData = await attRes.json();
        rawAtt = attData.attendance || {};
      }
      const normalized = buildNormalizedAttendance(loadedTeams, rawAtt);
      setAttendance(normalized);
      setSavedAttendance(normalized);
      return true;
    } catch (err) {
      setTeams([]);
      setAuthError(err instanceof Error ? err.message : "Failed to load registered teams.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playCardClick();
    if (await fetchTeams()) {
      sounds.playVisaGranted();
      setIsAuthenticated(true);
    } else {
      sounds.playLaserZap();
    }
  };

  const handleLogout = () => {
    sounds.playCardClick();
    setIsAuthenticated(false);
    setActiveTab("registry");
    setOrganizerIdInput("");
    setPasskeyInput("");
    setAuthError(null);
    setAttendanceNotice(null);
    setTeams([]);
    setAttendance({});
    setSavedAttendance({});
  };

  const toggleMemberAttendance = (teamId: string, memberIdx: number, memberCount: number) => {
    sounds.playCardClick();
    setAttendanceNotice(null);
    setAttendance((prev) => {
      const current = prev[teamId] || Array.from({ length: memberCount }, () => false);
      const nextRow = Array.from({ length: memberCount }, (_, i) =>
        i === memberIdx ? !current[i] : Boolean(current[i])
      );
      return { ...prev, [teamId]: nextRow };
    });
  };

  const toggleAllTeamAttendance = (teamId: string, memberCount: number) => {
    sounds.playCardClick();
    setAttendanceNotice(null);
    setAttendance((prev) => {
      const current = prev[teamId] || Array.from({ length: memberCount }, () => false);
      const allChecked = current.length >= memberCount && current.slice(0, memberCount).every(Boolean);
      const nextVal = !allChecked;
      return {
        ...prev,
        [teamId]: Array.from({ length: memberCount }, () => nextVal),
      };
    });
  };

  const pushAttendanceToDb = async () => {
    setIsPushingAttendance(true);
    setAttendanceNotice(null);
    sounds.playCardClick();

    // Only send teams modified locally so concurrent gates never overwrite each other
    const dirtyPatch: Record<string, boolean[]> = {};
    for (const t of teams) {
      const count = t.members?.length || 4;
      const cur = attendance[t.id] || [];
      const sav = savedAttendance[t.id] || [];
      const changed = Array.from({ length: count }, (_, i) => Boolean(cur[i]) !== Boolean(sav[i])).some(Boolean);
      if (changed) {
        dirtyPatch[t.id] = Array.from({ length: count }, (_, i) => Boolean(cur[i]));
      }
    }

    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Organizer-Id": organizerIdInput.trim(),
          "X-Organizer-Passkey": passkeyInput.trim(),
        },
        body: JSON.stringify({ attendance: dirtyPatch }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to push attendance.");
      }

      const normalized = buildNormalizedAttendance(teams, data.attendance || attendance);
      setAttendance(normalized);
      setSavedAttendance(normalized);
      sounds.playVisaGranted();
      setAttendanceNotice({
        type: "success",
        message:
          data.savedTeams > 0
            ? `Synced ${data.savedTeams} updated squad(s) & merged latest gate updates.`
            : "Synced with database (all gate updates up to date).",
      });
    } catch (err) {
      sounds.playLaserZap();
      setAttendanceNotice({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to push attendance.",
      });
    } finally {
      setIsPushingAttendance(false);
    }
  };

  const handleExportAttendance = async () => {
    if (!teams.length) return;
    sounds.playCardClick();
    setIsExportingXlsx(true);
    try {
      await exportAttendanceWorkbook(teams, attendance);
    } finally {
      setIsExportingXlsx(false);
    }
  };

  const hasUnsavedAttendance = useMemo(() => {
    for (const t of teams) {
      const count = t.members?.length || 4;
      const cur = attendance[t.id] || [];
      const sav = savedAttendance[t.id] || [];
      for (let i = 0; i < count; i++) {
        if (Boolean(cur[i]) !== Boolean(sav[i])) return true;
      }
    }
    return false;
  }, [teams, attendance, savedAttendance]);

  const attendanceStats = useMemo(() => {
    let presentStudents = 0;
    let totalStudents = 0;
    let fullTeams = 0;
    for (const t of teams) {
      const count = t.members?.length || 4;
      const row = attendance[t.id] || [];
      let teamPresent = 0;
      for (let i = 0; i < count; i++) {
        if (row[i]) teamPresent += 1;
      }
      presentStudents += teamPresent;
      totalStudents += count;
      if (count > 0 && teamPresent === count) fullTeams += 1;
    }
    return { presentStudents, totalStudents, fullTeams };
  }, [teams, attendance]);

  // Format date and time to Indian Standard Format: DD-MM-YYYY hh:mm:ss AM/PM (Asia/Kolkata)
  const formatIndianDateTime = (isoString?: string) => {
    if (!isoString) return "N/A";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;

      const parts = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).formatToParts(d);

      const day = parts.find((p) => p.type === "day")?.value || "01";
      const month = parts.find((p) => p.type === "month")?.value || "01";
      const year = parts.find((p) => p.type === "year")?.value || "2026";
      const hour = parts.find((p) => p.type === "hour")?.value || "12";
      const minute = parts.find((p) => p.type === "minute")?.value || "00";
      const second = parts.find((p) => p.type === "second")?.value || "00";
      const ampm = (parts.find((p) => p.type === "dayPeriod")?.value || "AM").toUpperCase();

      return `${day}-${month}-${year} ${hour}:${minute}:${second} ${ampm}`;
    } catch {
      return isoString;
    }
  };

  const exportCSV = () => {
    if (!teams.length) return;
    const headers = [
      "REGISTRATION_ID",
      "ARENA_PASSCODE",
      "TEAM_NAME",
      "CLUB_AFFILIATION",
      "TEAM_LEAD_NAME",
      "LEAD_DOMAIN",
      "LEAD_EMAIL",
      "LEAD_PHONE",
      "WEBDEV_SPECIALIST",
      "WEBDEV_PHONE",
      "CYBERSECURITY_SPECIALIST",
      "CYBERSECURITY_PHONE",
      "CLOUD_SPECIALIST",
      "CLOUD_PHONE",
      "NETWORKING_SPECIALIST",
      "NETWORKING_PHONE",
      "ALL_MEMBERS_ROSTER",
      "REGISTRATION_DATE_TIME (IST)",
    ];

    const getDomainPhone = (team: TeamSummary, domain: string) =>
      formatIndianPhone(team.members?.find((m) => m.domain === domain)?.phone || "");

    const rows = teams.map((t) => {
      const leader = t.members?.find((m) => m.isLeader);
      const leadName = leader?.name || "Unassigned";
      const leadDomain = leader?.domain || "N/A";
      const leadEmail = leader?.email || "N/A";
      const leadPhone = formatIndianPhone(leader?.phone || "");
      const allMembersFormatted =
        t.members
          ?.map(
            (m) =>
              `${m.name} (${m.domain}${m.isLeader ? " [LEAD]" : ""}${
                m.email ? ` - ${m.email}` : ""
              }${m.phone ? ` - Phone: ${formatIndianPhone(m.phone)}` : ""})`
          )
          .join(" | ") || "";

      return [
        `"${t.id}"`,
        `"${t.passcode || ""}"`,
        `"${t.teamName.replace(/"/g, '""')}"`,
        `"${t.clubName.replace(/"/g, '""')}"`,
        `"${leadName.replace(/"/g, '""')}"`,
        `"${leadDomain}"`,
        `"${leadEmail}"`,
        `"${leadPhone.replace(/"/g, '""')}"`,
        `"${(t.domainMap.webDev || "").replace(/"/g, '""')}"`,
        `"${getDomainPhone(t, "Web Development").replace(/"/g, '""')}"`,
        `"${(t.domainMap.cybersecurity || "").replace(/"/g, '""')}"`,
        `"${getDomainPhone(t, "Cybersecurity").replace(/"/g, '""')}"`,
        `"${(t.domainMap.cloud || "").replace(/"/g, '""')}"`,
        `"${getDomainPhone(t, "Cloud").replace(/"/g, '""')}"`,
        `"${(t.domainMap.networking || "").replace(/"/g, '""')}"`,
        `"${getDomainPhone(t, "Networking").replace(/"/g, '""')}"`,
        `"${allMembersFormatted.replace(/"/g, '""')}"`,
        `"${formatIndianDateTime(t.registeredAt)}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const downloadUrl = URL.createObjectURL(new Blob([csvContent], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.setAttribute("href", downloadUrl);
    link.setAttribute(
      "download",
      `Coderlands_Registrations_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
  };

  const filtered = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.teamName.toLowerCase().includes(q) ||
        t.clubName.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        Boolean(t.members?.some((m) => m.name.toLowerCase().includes(q)))
    );
  }, [teams, filterQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg animate-fadeIn overscroll-contain"
    >
      {/* =================================================================== */}
      {/* CASE 1: LOCKED ORGANIZER GATE (ID & PASSKEY REQUIRED)               */}
      {/* =================================================================== */}
      {!isAuthenticated ? (
        <div className="arena-dossier w-full max-w-md rounded-2xl p-6 sm:p-7 flex flex-col shadow-2xl relative">
          <button
            onClick={onClose}
            aria-label="Close organizer console"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-full bg-red-950/60 border border-red-700 flex items-center justify-center mb-3">
              <Lock className="w-6 h-6 text-red-400" />
            </div>
            <div className="font-techno text-xs uppercase tracking-widest text-red-500 font-bold">
              TECHNOVATION RESTRICTED ACCESS
            </div>
            <h3 className="font-sheepman text-2xl text-zinc-100 uppercase tracking-wide mt-1">
              ORGANIZER DESK LOGIN
            </h3>
            <p className="text-zinc-400 text-xs font-mono mt-1">
              Protected tournament console for event organizers only.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-mono uppercase font-bold text-zinc-300 block mb-1">
                Organizer ID:
              </label>
              <input
                type="text"
                autoFocus
                placeholder="Enter Organizer ID"
                value={organizerIdInput}
                onChange={(e) => setOrganizerIdInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/80 border border-zinc-700 focus:border-red-500 text-zinc-100 text-xs font-mono outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-mono uppercase font-bold text-zinc-300 block mb-1">
                Secret Passkey:
              </label>
              <input
                type="password"
                placeholder="••••••••••••"
                value={passkeyInput}
                onChange={(e) => setPasskeyInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/80 border border-zinc-700 focus:border-red-500 text-zinc-100 text-xs font-mono outline-none"
              />
            </div>

            {authError && (
              <div className="p-2.5 rounded-lg bg-red-950/80 border border-red-600 text-red-300 text-xs font-mono flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-rose-700 text-white font-sheepman tracking-widest text-sm uppercase shadow-laser hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <Unlock className="w-4 h-4" />
              <span>UNLOCK ARENA REGISTRY</span>
            </button>
          </form>

          {/* <div className="mt-5 pt-3 border-t border-zinc-800/80 text-[11px] font-mono text-zinc-500 text-center">
            Default credentials: <span className="text-zinc-400">ID: technovation</span> | <span className="text-zinc-400">Passkey: borderland2026</span>
          </div> */}
        </div>
      ) : (
        /* =================================================================== */
        /* CASE 2: UNLOCKED ORGANIZER CONSOLE (REGISTRY & CSV EXPORT)          */
        /* =================================================================== */
        <div className="w-full max-w-[96vw] xl:max-w-[1400px] max-h-[90vh] bg-[#0c0c14] border border-red-900/60 rounded-2xl p-6 flex flex-col shadow-laser overflow-hidden animate-fadeIn">
          {/* Modal Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-900/40 pb-4 mb-4">
            <div className="flex items-center gap-3">
              <ClubEmblem size={24} />
              <div>
                <h3 className="font-sheepman text-xl text-zinc-100 uppercase tracking-wide">
                  {activeTab === "attendance"
                    ? "CODERLANDS OFFLINE ATTENDANCE TRACKER"
                    : activeTab === "timer"
                    ? "CODERLANDS PITCH CLOCKMASTER"
                    : "CODERLANDS ARENA REGISTRATION REGISTRY"}
                </h3>
                <div className="text-xs text-zinc-400 font-mono flex flex-wrap items-center gap-3">
                  <span>
                    Squads: <span className="text-red-400 font-bold">{teams.length}</span>
                  </span>
                  {activeTab === "attendance" && (
                    <>
                      <span>·</span>
                      <span>
                        Present:{" "}
                        <span className="text-emerald-400 font-bold">
                          {attendanceStats.presentStudents} / {attendanceStats.totalStudents}
                        </span>
                      </span>
                      <span>·</span>
                      <span>
                        Full Teams:{" "}
                        <span className="text-amber-300 font-bold">
                          {attendanceStats.fullTeams} / {teams.length}
                        </span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Registry vs Attendance Switcher */}
              <div className="inline-flex rounded-lg bg-zinc-900/90 border border-zinc-700 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playCardClick();
                    setActiveTab("registry");
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                    activeTab === "registry"
                      ? "bg-[#ff113a] text-white font-bold shadow-sm"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>REGISTRY</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playCardClick();
                    setActiveTab("attendance");
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                    activeTab === "attendance"
                      ? "bg-[#ff113a] text-white font-bold shadow-sm"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>ATTENDANCE</span>
                  {hasUnsavedAttendance && (
                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" title="Unsaved attendance changes" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playCardClick();
                    setActiveTab("timer");
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all ${
                    activeTab === "timer"
                      ? "bg-[#ff113a] text-white font-bold shadow-sm"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>TIMER</span>
                </button>
              </div>

              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 font-mono hover:text-red-400 hover:border-red-600 flex items-center gap-1.5 cursor-pointer transition-all"
                title="Lock Console"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>LOCK</span>
              </button>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeTab === "timer" ? (
            <PitchTimer />
          ) : (
            <>
              {/* Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={
                  activeTab === "attendance"
                    ? "Search team name, member name, club, or ID..."
                    : "Search team, member, club, or ID..."
                }
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-2 rounded-lg bg-black/60 border border-zinc-800 text-xs text-zinc-200 outline-none focus:border-red-500 font-mono"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={fetchTeams}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 font-mono hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                <span>REFRESH</span>
              </button>

              {activeTab === "attendance" ? (
                <>
                  <button
                    type="button"
                    onClick={pushAttendanceToDb}
                    disabled={isPushingAttendance || !teams.length}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-40 ${
                      hasUnsavedAttendance
                        ? "bg-[#ff113a] hover:bg-[#e00e33] text-white shadow-[0_0_20px_rgba(255,17,58,0.4)]"
                        : "bg-zinc-900 border border-red-800/70 text-red-200 hover:border-red-500"
                    }`}
                  >
                    <UploadCloud className={`w-3.5 h-3.5 ${isPushingAttendance ? "animate-bounce" : ""}`} />
                    <span>
                      {isPushingAttendance
                        ? "PUSHING..."
                        : hasUnsavedAttendance
                        ? "PUSH ATTENDANCE *"
                        : "PUSH ATTENDANCE"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportAttendance}
                    disabled={isExportingXlsx || !teams.length}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 font-mono hover:text-white hover:border-emerald-500 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-sm"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-bold">
                      {isExportingXlsx ? "EXPORTING..." : "EXPORT ATTENDANCE (.XLSX)"}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  onClick={exportCSV}
                  disabled={!teams.length}
                  className="px-3.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 font-mono hover:text-white hover:border-emerald-500 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-bold">EXPORT CSV (ALL DETAILS)</span>
                </button>
              )}
            </div>
          </div>

          {authError && <p role="alert" className="mb-3 text-xs text-red-400">{authError}</p>}
          {activeTab === "attendance" && attendanceNotice && (
            <div
              role="status"
              className={`mb-3 px-3.5 py-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                attendanceNotice.type === "success"
                  ? "bg-emerald-950/50 border-emerald-700/70 text-emerald-200"
                  : "bg-red-950/60 border-red-700/70 text-red-200"
              }`}
            >
              <span>{attendanceNotice.message}</span>
              <button
                type="button"
                onClick={() => setAttendanceNotice(null)}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Teams / Attendance Table */}
          <div
            data-lenis-prevent
            className="flex-1 min-h-0 overflow-y-auto overflow-x-auto overscroll-contain rounded-xl border border-zinc-800 bg-black/40 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {activeTab === "attendance" ? (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-zinc-900/90 text-zinc-400 uppercase text-[10px] tracking-wider border-b border-zinc-800 sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-3">Team Name</th>
                    <th className="px-2.5 py-3 text-center">All</th>
                    <th className="px-2.5 py-3">Member 1</th>
                    <th className="px-2 py-3 text-center">P</th>
                    <th className="px-2.5 py-3">Member 2</th>
                    <th className="px-2 py-3 text-center">P</th>
                    <th className="px-2.5 py-3">Member 3</th>
                    <th className="px-2 py-3 text-center">P</th>
                    <th className="px-2.5 py-3">Member 4</th>
                    <th className="px-2 py-3 text-center">P</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-zinc-500 font-body">
                        No teams or members found matching &ldquo;{filterQuery}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((t) => {
                      const members = t.members || [];
                      const count = members.length || 4;
                      const rowChecks = attendance[t.id] || Array.from({ length: count }, () => false);
                      const allChecked = count > 0 && rowChecks.slice(0, count).every(Boolean);

                      return (
                        <tr
                          key={t.id}
                          className={`transition-colors ${
                            allChecked ? "bg-emerald-950/15 hover:bg-emerald-950/25" : "hover:bg-red-950/20"
                          }`}
                        >
                          <td className="px-3 py-2.5 align-middle">
                            <div className="font-sheepman text-sm text-zinc-100 leading-tight">{t.teamName}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">
                              {t.id} · {t.clubName}
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5 text-center align-middle border-r border-zinc-800/70">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              onChange={() => toggleAllTeamAttendance(t.id, count)}
                              aria-label={`Mark all members present for ${t.teamName}`}
                              className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                            />
                          </td>
                          {[0, 1, 2, 3].map((idx) => {
                            const member = members[idx];
                            const isPresent = Boolean(rowChecks[idx]);
                            return (
                              <React.Fragment key={idx}>
                                <td className="px-2.5 py-2.5 align-middle">
                                  {member ? (
                                    <div>
                                      <div
                                        className={`leading-tight ${
                                          isPresent ? "text-emerald-300 font-semibold" : "text-zinc-200"
                                        }`}
                                      >
                                        {member.name}
                                      </div>
                                      <div className="text-[10px] text-zinc-500 mt-0.5">{member.domain}</div>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-600">—</span>
                                  )}
                                </td>
                                <td className="px-2 py-2.5 text-center align-middle border-r border-zinc-800/40 last:border-r-0">
                                  {member ? (
                                    <input
                                      type="checkbox"
                                      checked={isPresent}
                                      onChange={() => toggleMemberAttendance(t.id, idx, count)}
                                      aria-label={`Mark ${member.name} present`}
                                      className="w-4 h-4 rounded accent-[#ff113a] cursor-pointer"
                                    />
                                  ) : null}
                                </td>
                              </React.Fragment>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs font-mono">
              <thead className="bg-zinc-900/80 text-zinc-400 uppercase text-[10px] tracking-wider border-b border-zinc-800 sticky top-0">
                <tr>
                  <th className="px-2.5 py-3">Team ID</th>
                  <th className="px-2.5 py-3">Passcode</th>
                  <th className="px-2.5 py-3">Team Name</th>
                  <th className="px-2.5 py-3">Club</th>
                  <th className="px-2.5 py-3">Team Lead</th>
                  <th className="px-2.5 py-3">WebDev</th>
                  <th className="px-2.5 py-3">Cyber</th>
                  <th className="px-2.5 py-3">Cloud</th>
                  <th className="px-2.5 py-3">Network</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-zinc-500 font-body">
                      No team registrations found matching query.
                    </td>
                  </tr>
                ) : (
                  filtered.map((t) => {
                    const lead = t.members?.find((m) => m.isLeader);
                    const renderDomainCell = (domain: string, fallbackName: string) => {
                      const member = t.members?.find((m) => m.domain === domain);
                      const displayName = member?.name || fallbackName || "—";
                      const phone = formatIndianPhone(member?.phone || "");
                      return (
                        <td className="p-3 text-zinc-200 align-top">
                          <div>{displayName}</div>
                          {phone && (
                            <div className="text-[10px] text-zinc-400 mt-0.5 whitespace-nowrap">
                              {phone}
                            </div>
                          )}
                        </td>
                      );
                    };

                    return (
                      <tr key={t.id} className="hover:bg-red-950/20 transition-colors">
                        <td className="p-3 font-bold text-red-400 whitespace-nowrap align-top">{t.id}</td>
                        <td className="p-3 font-mono font-bold text-amber-300 whitespace-nowrap align-top">{t.passcode || "—"}</td>
                        <td className="p-3 font-sheepman text-sm text-zinc-100 align-top">{t.teamName}</td>
                        <td className="p-3 text-zinc-400 align-top">{t.clubName}</td>
                        <td className="p-3 text-amber-400 font-medium align-top">
                          {lead ? (
                            <>
                              <div>★ {lead.name} ({lead.domain})</div>
                              {lead.phone?.trim() && (
                                <div className="text-[10px] text-amber-200/70 font-normal mt-0.5 whitespace-nowrap">
                                  {formatIndianPhone(lead.phone)}
                                </div>
                              )}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        {renderDomainCell("Web Development", t.domainMap.webDev)}
                        {renderDomainCell("Cybersecurity", t.domainMap.cybersecurity)}
                        {renderDomainCell("Cloud", t.domainMap.cloud)}
                        {renderDomainCell("Networking", t.domainMap.networking)}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            )}
          </div>
            </>
          )}

          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-500 font-mono">
            <span>Authenticated Organizer: {organizerIdInput.trim()}</span>
            <span>Technovation © 2026</span>
          </div>
        </div>
      )}
    </div>
  );
}
