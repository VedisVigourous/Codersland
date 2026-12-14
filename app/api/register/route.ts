import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { verifyOrganizerRequest, NO_STORE_HEADERS } from "@/lib/organizerAuth";

export async function POST() {
  return NextResponse.json(
    { error: "Registrations for Coderlands 2026 are now closed. Thank you for visiting!" },
    { status: 403 }
  );
}

export async function GET(req: NextRequest) {
  const authError = verifyOrganizerRequest(req);
  if (authError) return authError;

  try {
    const teams = await getRegistrations();
    return NextResponse.json({
      count: teams.length,
      teams: teams.map((t) => ({
        id: t.id,
        passcode: t.passcode,
        teamName: t.teamName,
        clubName: t.clubName,
        registeredAt: t.registeredAt,
        domainMap: t.domainMap,
        members: t.members,
      })),
    }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return NextResponse.json({ error: "Failed to read registrations." }, { status: 500 });
  }
}
