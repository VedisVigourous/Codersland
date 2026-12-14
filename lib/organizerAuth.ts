import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * Verifies Organizer Desk credentials from request headers using constant-time comparison.
 * Returns null if authorized, or a 401 NextResponse if unauthorized.
 */
export function verifyOrganizerRequest(req: NextRequest): NextResponse | null {
  const organizerId = process.env.ORGANIZER_ID?.trim() || "technoAdmin";
  const passkey = process.env.ORGANIZER_PASSKEY?.trim() || "coderland2k26";

  const suppliedPasskey = Buffer.from(req.headers.get("x-organizer-passkey") || "");
  const expectedPasskey = Buffer.from(passkey);

  if (
    req.headers.get("x-organizer-id")?.toLowerCase() !== organizerId.toLowerCase() ||
    suppliedPasskey.length !== expectedPasskey.length ||
    !timingSafeEqual(suppliedPasskey, expectedPasskey)
  ) {
    return NextResponse.json(
      { error: "Invalid Organizer ID or Passkey." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  return null;
}
