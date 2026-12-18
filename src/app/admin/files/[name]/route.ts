import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getPrescription } from "@/lib/storage";

// Prescriptions are private: only a signed-in admin can open them.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { name } = await params;
  const decoded = decodeURIComponent(name);

  if (!/^(prescriptions\/)?[a-f0-9-]+\.(jpg|png|webp|pdf)$/i.test(decoded)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = await getPrescription(decoded);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
    },
  });
}