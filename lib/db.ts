import fs from "fs";
import path from "path";
import { Redis } from "@upstash/redis";
import { isValidPhoneNumber, formatIndianPhone } from "./phone";

export interface TeamMember {
  name: string;
  email: string;
  phone?: string;
  isLeader: boolean;
  domain: "Web Development" | "Cybersecurity" | "Cloud" | "Networking";
}

export interface TeamRegistration {
  id: string; // e.g. CL-2026-A7F2
  passcode: string; // e.g. CODER-9K2M
  clubName: string;
  teamName: string;
  members: TeamMember[];
  registeredAt: string;
  status: "CONFIRMED" | "VISA_GRANTED";
  visaDays: number;
  ipAddress?: string;
  domainMap: {
    webDev: string;
    cybersecurity: string;
    cloud: string;
    networking: string;
  };
}

// Dynamically resolve Upstash Redis / Vercel KV environment variables
function getRedisCredentials(): { url?: string; token?: string } {
  let url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    process.env.REDIS_REST_URL;

  let token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    process.env.REDIS_REST_TOKEN;

  // Fallback scan for any environment variables created by Upstash Marketplace Integration
  if (!url || !token) {
    for (const [key, val] of Object.entries(process.env)) {
      if (!val) continue;
      const upper = key.toUpperCase();
      if (
        (upper.includes("UPSTASH") || upper.includes("REDIS") || upper.includes("KV")) &&
        upper.includes("URL") &&
        val.startsWith("https://")
      ) {
        if (!url) url = val;
      }
      if (
        (upper.includes("UPSTASH") || upper.includes("REDIS") || upper.includes("KV")) &&
        (upper.includes("TOKEN") || upper.includes("REST_TOKEN")) &&
        !upper.includes("READ_ONLY")
      ) {
        if (!token) token = val;
      }
    }
  }

  return { url, token };
}

const creds = getRedisCredentials();
export const isCloudDb = Boolean(creds.url && creds.token);

const redis = isCloudDb
  ? new Redis({
      url: creds.url!,
      token: creds.token!,
    })
  : null;

const DATA_DIR = path.join(process.cwd(), "data");
const REGISTRATIONS_FILE = path.join(DATA_DIR, "registrations.json");
const ATTENDANCE_FILE = path.join(DATA_DIR, "attendance.json");
const AUDIT_LOG_FILE = path.join(DATA_DIR, "audit_log.jsonl");
const QUIZ_SYNC_FILE = path.join(DATA_DIR, "quiz_event_teams.json");

// Safely ensure data directory exists for local development
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // Ignored in read-only serverless environments
}

// In-memory Mutex Queue to guarantee serial atomic execution for high concurrency
class AsyncMutex {
  private queue: Promise<void> = Promise.resolve();

  dispatch<T>(action: () => Promise<T> | T): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue = this.queue.then(async () => {
        try {
          const result = await action();
          resolve(result);
        } catch (err) {
          reject(err);
        }
      });
    });
  }
}

const dbMutex = new AsyncMutex();

// Local file reading fallback
function readRegistrationsFromDisk(): TeamRegistration[] {
  try {
    if (!fs.existsSync(REGISTRATIONS_FILE)) {
      return [];
    }
    const data = fs.readFileSync(REGISTRATIONS_FILE, "utf8");
    if (!data.trim()) return [];
    return JSON.parse(data);
  } catch (err) {
    console.error("Local disk read fallback:", err);
    return [];
  }
}

// Unified reader (Redis cloud DB with local disk fallback)
async function readRegistrationsUnified(): Promise<TeamRegistration[]> {
  if (redis) {
    try {
      const data = await redis.get<TeamRegistration[] | string>("coderlands:registrations");
      if (!data) return [];
      if (Array.isArray(data)) return data;
      if (typeof data === "string") return JSON.parse(data);
      return [];
    } catch (err) {
      console.error("Upstash Redis read error, trying local fallback:", err);
      return readRegistrationsFromDisk();
    }
  }
  return readRegistrationsFromDisk();
}

// Local file atomic writing
function writeRegistrationsToDisk(registrations: TeamRegistration[]): void {
  try {
    const tempPath = path.join(DATA_DIR, `temp_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.json`);
    const content = JSON.stringify(registrations, null, 2);
    fs.writeFileSync(tempPath, content, "utf8");
    fs.renameSync(tempPath, REGISTRATIONS_FILE);

    // Sync quiz event teams schema
    const quizTeamMap = registrations.map((t) => ({
      teamId: t.id,
      passcode: t.passcode,
      teamName: t.teamName,
      clubName: t.clubName,
      domains: {
        "Web Development": t.domainMap.webDev,
        "Cybersecurity": t.domainMap.cybersecurity,
        "Cloud": t.domainMap.cloud,
        "Networking": t.domainMap.networking,
      },
      members: t.members,
    }));
    fs.writeFileSync(QUIZ_SYNC_FILE, JSON.stringify(quizTeamMap, null, 2), "utf8");
  } catch (err) {
    console.error("Local disk write error (expected on serverless):", err);
  }
}

// Unified writer (Redis cloud DB with local disk fallback)
async function writeRegistrationsUnified(registrations: TeamRegistration[]): Promise<void> {
  if (redis) {
    try {
      await redis.set("coderlands:registrations", registrations);
      return;
    } catch (err) {
      console.error("Upstash Redis write error:", err);
      throw new Error("Cloud database write failed: " + (err instanceof Error ? err.message : String(err)));
    }
  }
  writeRegistrationsToDisk(registrations);
}

// Append-only Write Ahead Log (WAL)
async function appendAuditLog(event: string, payload: any): Promise<void> {
  if (redis) {
    try {
      await redis.lpush(
        "coderlands:audit_log",
        JSON.stringify({
          timestamp: new Date().toISOString(),
          event,
          payload,
        })
      );
      return;
    } catch (err) {
      console.error("Redis audit log error:", err);
    }
  }
  try {
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      event,
      payload,
    }) + "\n";
    fs.appendFileSync(AUDIT_LOG_FILE, entry, "utf8");
  } catch {
    // Silent fail in read-only environments
  }
}

// In-memory rate limiting map for local dev fallback
const localRateLimits = new Map<string, { count: number; expiresAt: number }>();

export async function checkRateLimit(ip: string): Promise<{
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
}> {
  const safeIp = ip.trim() || "anonymous";
  const limit = 3; // Max 3 registrations
  const windowSec = 180; // per 3-minute window

  if (redis) {
    try {
      const key = `coderlands:ratelimit:${safeIp}`;
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSec);
      }
      if (count > limit) {
        const ttl = await redis.ttl(key);
        return { allowed: false, remaining: 0, retryAfter: ttl > 0 ? ttl : windowSec };
      }
      return { allowed: true, remaining: limit - count };
    } catch (err) {
      console.error("Redis rate limit check error:", err);
      // Fall through to in-memory check
    }
  }

  // Local in-memory rate limiter fallback
  const now = Date.now();
  const entry = localRateLimits.get(safeIp);
  if (!entry || now > entry.expiresAt) {
    localRateLimits.set(safeIp, { count: 1, expiresAt: now + windowSec * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.expiresAt - now) / 1000);
    return { allowed: false, remaining: 0, retryAfter };
  }

  entry.count++;
  return { allowed: true, remaining: limit - entry.count };
}

// Generate unique Team ID and Passcode
function generateTeamId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let random = "";
  for (let i = 0; i < 4; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CL-2026-${random}`;
}

function generatePasscode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let random = "";
  for (let i = 0; i < 4; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CODER-${random}`;
}

export type AttendanceMap = Record<string, boolean[]>;

function readAttendanceFromDisk(): AttendanceMap {
  try {
    if (!fs.existsSync(ATTENDANCE_FILE)) return {};
    const data = fs.readFileSync(ATTENDANCE_FILE, "utf8");
    if (!data.trim()) return {};
    return JSON.parse(data);
  } catch (err) {
    console.error("Local attendance read fallback:", err);
    return {};
  }
}

async function readAttendanceUnified(): Promise<AttendanceMap> {
  if (redis) {
    try {
      const [legacyRaw, hashRaw] = await Promise.all([
        redis.get<AttendanceMap | string>("coderlands:attendance"),
        redis.hgetall<Record<string, boolean[] | string>>("coderlands:attendance_hash"),
      ]);

      const merged: AttendanceMap = {};
      if (legacyRaw) {
        const parsed = typeof legacyRaw === "string" ? JSON.parse(legacyRaw) : legacyRaw;
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed)) {
            if (Array.isArray(v)) merged[k] = v.map(Boolean);
          }
        }
      }
      if (hashRaw && typeof hashRaw === "object") {
        for (const [k, v] of Object.entries(hashRaw)) {
          const arr = typeof v === "string" ? JSON.parse(v) : v;
          if (Array.isArray(arr)) merged[k] = arr.map(Boolean);
        }
      }
      return merged;
    } catch (err) {
      console.error("Upstash Redis attendance read error, trying local fallback:", err);
      return readAttendanceFromDisk();
    }
  }
  return readAttendanceFromDisk();
}

export async function getAttendance(): Promise<AttendanceMap> {
  return dbMutex.dispatch(async () => {
    return readAttendanceUnified();
  });
}

export async function mergeAttendance(patch: AttendanceMap): Promise<AttendanceMap> {
  return dbMutex.dispatch(async () => {
    const patchKeys = Object.keys(patch);
    let merged: AttendanceMap;

    if (redis) {
      try {
        if (patchKeys.length > 0) {
          await redis.hset("coderlands:attendance_hash", patch);
        }
        merged = await readAttendanceUnified();
      } catch (err) {
        console.error("Upstash Redis attendance merge error:", err);
        throw new Error("Cloud attendance save failed: " + (err instanceof Error ? err.message : String(err)));
      }
    } else {
      const existing = readAttendanceFromDisk();
      merged = { ...existing, ...patch };
      try {
        const tempPath = path.join(DATA_DIR, `temp_att_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.json`);
        fs.writeFileSync(tempPath, JSON.stringify(merged, null, 2), "utf8");
        fs.renameSync(tempPath, ATTENDANCE_FILE);
      } catch (err) {
        console.error("Local attendance write error:", err);
      }
    }

    if (patchKeys.length > 0) {
      const totalPresent = Object.values(merged).reduce(
        (sum, row) => sum + row.filter(Boolean).length,
        0
      );
      await appendAuditLog("ATTENDANCE_MERGED", {
        updatedTeams: patchKeys.length,
        totalTeamsTracked: Object.keys(merged).length,
        totalPresent,
      });
    }

    return merged;
  });
}

// Public API Functions wrapped in Mutex
export async function getRegistrations(): Promise<TeamRegistration[]> {
  return dbMutex.dispatch(async () => {
    return readRegistrationsUnified();
  });
}

export async function findTeamById(id: string): Promise<TeamRegistration | null> {
  const teams = await getRegistrations();
  return teams.find((t) => t.id.toLowerCase() === id.toLowerCase()) || null;
}

export interface RegisterInput {
  clubName: string;
  teamName: string;
  members: TeamMember[];
  ipAddress?: string;
}

export async function registerTeam(input: RegisterInput): Promise<{
  success: boolean;
  team?: TeamRegistration;
  error?: string;
}> {
  return dbMutex.dispatch(async () => {
    // 1. Basic validation
    const club = input.clubName?.trim();
    const team = input.teamName?.trim();

    if (!club) return { success: false, error: "Club Name is mandatory." };
    if (!team) return { success: false, error: "Team Name is mandatory." };
    if (!Array.isArray(input.members) || input.members.length !== 4) {
      return { success: false, error: "A team must have exactly 4 members." };
    }

    // 2. Member validation
    for (let i = 0; i < 4; i++) {
      const m = input.members[i];
      if (!m.name || !m.name.trim()) {
        return { success: false, error: `Member #${i + 1} name is missing.` };
      }
      if (!isValidPhoneNumber(m.phone)) {
        return {
          success: false,
          error: `Please enter a valid 10-digit phone number for Member #${i + 1} (${m.name}).`,
        };
      }
      const email = m.email?.trim().toLowerCase();
      if (!email) {
        return { success: false, error: `Member #${i + 1} (${m.name}) email is required.` };
      }
      if (!email.endsWith("@abes.ac.in")) {
        return {
          success: false,
          error: `Member #${i + 1} (${m.name}) must use an official @abes.ac.in college email address.`,
        };
      }
    }

    // 3. Exactly 1 team leader
    const leaders = input.members.filter((m) => m.isLeader);
    if (leaders.length !== 1) {
      return { success: false, error: "Please designate exactly one member as Team Lead." };
    }

    // 4. Domains validation
    const requiredDomains: Array<TeamMember["domain"]> = [
      "Web Development",
      "Cybersecurity",
      "Cloud",
      "Networking",
    ];

    const selectedDomains = input.members.map((m) => m.domain);
    for (const req of requiredDomains) {
      if (!selectedDomains.includes(req)) {
        return { success: false, error: `The domain '${req}' must be assigned to one member.` };
      }
    }

    // 5. Check duplicate team names & student emails
    const existing = await readRegistrationsUnified();
    const duplicate = existing.find(
      (t) => t.teamName.toLowerCase().trim() === team.toLowerCase()
    );
    if (duplicate) {
      return {
        success: false,
        error: `Team name "${team}" is already registered. Please choose a different name.`,
      };
    }

    // Check if any member's email has already been used in an existing squad
    for (const member of input.members) {
      const email = member.email?.trim().toLowerCase();
      if (!email) continue;
      const emailRegistered = existing.find((t) =>
        t.members.some((m) => m.email?.trim().toLowerCase() === email)
      );
      if (emailRegistered) {
        return {
          success: false,
          error: `College email "${member.email}" is already registered under squad "${emailRegistered.teamName}". Each student may only register in one squad.`,
        };
      }
    }

    // 6. Build Registration Record
    const id = generateTeamId();
    const passcode = generatePasscode();

    const webDevMember = input.members.find((m) => m.domain === "Web Development")?.name || "";
    const cyberMember = input.members.find((m) => m.domain === "Cybersecurity")?.name || "";
    const cloudMember = input.members.find((m) => m.domain === "Cloud")?.name || "";
    const netMember = input.members.find((m) => m.domain === "Networking")?.name || "";

    const newRegistration: TeamRegistration = {
      id,
      passcode,
      clubName: club,
      teamName: team,
      members: input.members.map((m) => ({
        name: m.name.trim(),
        email: m.email?.trim() || "",
        phone: formatIndianPhone(m.phone),
        isLeader: Boolean(m.isLeader),
        domain: m.domain,
      })),
      registeredAt: new Date().toISOString(),
      status: "VISA_GRANTED",
      visaDays: 14,
      ipAddress: input.ipAddress || "anonymous",
      domainMap: {
        webDev: webDevMember,
        cybersecurity: cyberMember,
        cloud: cloudMember,
        networking: netMember,
      },
    };

    // 7. Unified Write & WAL Append
    existing.push(newRegistration);
    await writeRegistrationsUnified(existing);
    await appendAuditLog("TEAM_REGISTERED", {
      teamId: id,
      teamName: team,
      clubName: club,
    });

    return {
      success: true,
      team: newRegistration,
    };
  });
}
