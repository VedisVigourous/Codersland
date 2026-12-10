import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { registerTeam, getRegistrations, checkRateLimit } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";

    // 1. Anti-Bot Honeypot trap check
    if (body.website || body.honeypot || body.trap) {
      return NextResponse.json(
        { error: "Security check triggered. Automated submission rejected." },
        { status: 400 }
      );
    }

    // 2. IP Rate Limiter (Max 3 submissions per 3 minutes per IP)
    const rateCheck = await checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Too many requests from your IP. Please wait ${rateCheck.retryAfter || 180} seconds before attempting another registration.`,
        },
        { status: 429 }
      );
    }

    const result = await registerTeam({
      ...body,
      ipAddress: ip,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Registration rejected by Coderlands." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "VISA_GRANTED: Application approved for Coderlands arena.",
      team: result.team,
    });
  } catch (err: any) {
    console.error("API error during team registration:", err);
    return NextResponse.json(
      { error: "Internal arena server anomaly. Submission safely held." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const organizerId = process.env.ORGANIZER_ID?.trim() || "technoAdmin";
  const passkey = process.env.ORGANIZER_PASSKEY?.trim();
  const headers = { "Cache-Control": "no-store" };
  if (!passkey) {
    return NextResponse.json({ error: "Organizer access is not configured." }, { status: 503, headers });
  }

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
