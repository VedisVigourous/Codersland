import { NextRequest, NextResponse } from "next/server";
import { getAttendance, mergeAttendance, type AttendanceMap } from "@/lib/db";
import { verifyOrganizerRequest, NO_STORE_HEADERS } from "@/lib/organizerAuth";

export async function GET(req: NextRequest) {
  const authError = verifyOrganizerRequest(req);
  if (authError) return authError;

  try {
    const attendance = await getAttendance();
    return NextResponse.json({ attendance }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Failed to read attendance." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  const authError = verifyOrganizerRequest(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const raw = body?.attendance;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json(
        { error: "Invalid attendance payload." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const sanitized: AttendanceMap = {};
    for (const [teamId, checks] of Object.entries(raw)) {
      if (typeof teamId !== "string" || !Array.isArray(checks)) continue;
      sanitized[teamId.trim()] = checks.slice(0, 4).map((val) => Boolean(val));
    }

    const merged = await mergeAttendance(sanitized);

    return NextResponse.json(
      {
        success: true,
        savedTeams: Object.keys(sanitized).length,
        attendance: merged,
        updatedAt: new Date().toISOString(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save attendance." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
