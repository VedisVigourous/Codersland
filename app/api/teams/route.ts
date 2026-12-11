import { NextRequest, NextResponse } from "next/server";
import { getRegistrations, findTeamById } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const teamId = searchParams.get("teamId")?.trim() || "";
  const passcode = searchParams.get("passcode")?.trim() || "";
  const domain = searchParams.get("domain")?.trim() || ""; // e.g. "Cloud"

  const allTeams = await getRegistrations();

  // If credentials provided for Quiz authentication
  if (teamId || passcode) {
    const matched = allTeams.find(
      (t) =>
        (!teamId || t.id.toLowerCase() === teamId.toLowerCase()) &&
        (!passcode || t.passcode.toLowerCase() === passcode.toLowerCase())
    );

    if (!matched) {
      return NextResponse.json({ error: "Invalid Team ID or Passcode" }, { status: 401 });
    }

    // Determine current domain representative
    let activePlayer = null;
    if (domain) {
      const member = matched.members.find(
        (m) => m.domain.toLowerCase() === domain.toLowerCase()
      );
      activePlayer = member ? member.name : null;
    }

    return NextResponse.json({
      authenticated: true,
      teamId: matched.id,
      passcode: matched.passcode,
      teamName: matched.teamName,
      clubName: matched.clubName,
      status: matched.status,
      visaDays: matched.visaDays,
      registeredAt: matched.registeredAt,
      members: matched.members.map(({ phone, ...member }) => member),
      domainMap: matched.domainMap,
      activePlayerForDomain: activePlayer,
    });
  }

  // Return public team list for leaderboard / check-in
  return NextResponse.json({
    totalTeams: allTeams.length,
    teams: allTeams.map((t) => ({
      id: t.id,
      teamName: t.teamName,
      clubName: t.clubName,
      status: t.status,
      domainMap: t.domainMap,
    })),
  });
}
