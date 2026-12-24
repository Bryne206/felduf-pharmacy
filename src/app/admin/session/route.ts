import { NextResponse, type NextRequest } from "next/server";
import { destroySession, renewSession } from "@/lib/auth";
import { IDLE_SECONDS, LEAVE_SECONDS } from "@/lib/session";

// Called by AdminSession: ?do=stay while staff are working, ?do=leave when the
// admin is closed, ?do=end when it has been left alone too long.
export async function POST(req: NextRequest) {
  const what = req.nextUrl.searchParams.get("do");
  if (what === "end") {
    await destroySession();
    return new NextResponse(null, { status: 204 });
  }
  const ok = await renewSession(what === "leave" ? LEAVE_SECONDS : IDLE_SECONDS);
  return new NextResponse(null, { status: ok ? 204 : 401 });
}
