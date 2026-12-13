import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";

export async function POST() {
  return NextResponse.json(
    { error: "Registrations for Coderlands 2026 are now closed. Thank you for visiting!" },
    { status: 403 }
  );
}

export async function GET(req: NextRequest) {
  const organizerId = process.env.ORGANIZER_ID?.trim() || "technoAdmin";
  const passkey = process.env.ORGANIZER_PASSKEY?.trim() || "coderland2k26";
  const headers = { "Cache-Control": "no-store" };

  const suppliedPasskey = Buffer.from(req.headers.get("x-organizer-passkey") || "");
  const expectedPasskey = Buffer.from(passkey);
  if (
    req.headers.get("x-organizer-id")?.toLowerCase() !== organizerId.toLowerCase() ||
    suppliedPasskey.length !== expectedPasskey.length ||
    !timingSafeEqual(suppliedPasskey, expectedPasskey)
  ) {
    return NextResponse.json({ error: "Invalid Organizer ID or Passkey." }, { status: 401, headers });
  }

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
    }, { headers });
  } catch (err) {
    return NextResponse.json({ error: "Failed to read registrations." }, { status: 500 });
  }
}
