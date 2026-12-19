import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { currentCustomer } from "@/lib/customerAuth";
import { getCustomerAvatar } from "@/lib/storage";

// Customer profile photos: only that customer and signed-in staff can see them.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const me = await currentCustomer();
  const own = me?.avatarKey === `customers/${name}`;
  if (!own && !(await isAdmin())) return new NextResponse("Not found", { status: 404 });
  const file = await getCustomerAvatar(name);
  if (!file) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
