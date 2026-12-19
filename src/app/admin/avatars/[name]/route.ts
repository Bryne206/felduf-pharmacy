import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getStaffAvatar } from "@/lib/storage";

// Staff profile photos: only signed-in staff can see them.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) return new NextResponse("Unauthorized", { status: 401 });
  const { name } = await params;
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const file = await getStaffAvatar(name);
  if (!file) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      // Each upload gets a new name, so the browser may keep it, but no shared cache may.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
