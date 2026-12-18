import { NextResponse } from "next/server";
import { getProductImage } from "@/lib/storage";

// Public product photos. Only files under products/ can be reached here,
// and the name must look like one we created, so nothing else is exposed.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const file = await getProductImage(name);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      // s-maxage lets Vercel's CDN keep a copy, so each photo is fetched from R2 once.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
