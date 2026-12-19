import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const MAX_BYTES = 5 * 1024 * 1024;

export const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

// Looks at the first bytes of a file to see what it really is, instead of
// trusting the name or type the uploader claims.
function sniff(buf: Buffer): "jpg" | "png" | "webp" | "pdf" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.length > 4 && buf.toString("ascii", 0, 4) === "%PDF") return "pdf";
  return null;
}

// One client per server instance instead of one per request.
let client: S3Client | null = null;

function getR2Client() {
  if (client) return client;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    const missing = [
      !accountId && "R2_ACCOUNT_ID",
      !accessKeyId && "R2_ACCESS_KEY_ID",
      !secretAccessKey && "R2_SECRET_ACCESS_KEY",
    ].filter(Boolean);
    throw new Error(`Missing R2 environment variables: ${missing.join(", ")}`);
  }

  client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
  return client;
}

// Prescriptions are stored in a private R2 bucket rather than local disk.
export async function savePrescription(
  file: File,
): Promise<{ name: string } | { error: string }> {
  const ext = TYPES[file.type];
  if (!ext) return { error: "Prescription must be a JPG, PNG, WebP or PDF file." };
  if (file.size > MAX_BYTES) return { error: "Prescription file must be under 5 MB." };

  const bucket = process.env.R2_BUCKET;
  if (!bucket) return { error: "Storage bucket is not configured." };

  const body = Buffer.from(await file.arrayBuffer());
  const real = sniff(body);
  if (!real) return { error: "That file doesn't look like a real image or PDF." };
  const key = `prescriptions/${randomUUID()}.${real}`;

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: CONTENT_TYPES[real],
    }),
  );

  return { name: key };
}

export async function getPrescription(
  name: string,
): Promise<{ body: Uint8Array; contentType: string } | null> {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) return null;

  const key = name.startsWith("prescriptions/") ? name : `prescriptions/${name}`;
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  const fallbackType = CONTENT_TYPES[ext] ?? "application/octet-stream";

  try {
    const res = await getR2Client().send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
    if (!res.Body) return null;

    const body = await res.Body.transformToByteArray();
    return {
      body,
      contentType: res.ContentType ?? fallbackType,
    };
  } catch {
    return null;
  }
}

/* ---------- Product and news photos ---------- */

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
// Photos are shrunk in the browser first, so real files are far smaller than this.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Saves into the same R2 bucket under products/. Prescriptions stay private
// because only products/ files are ever served publicly (see /media/products).
export async function saveProductImage(
  file: File,
): Promise<{ url: string } | { error: string }> {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { error: "Photo must be a JPG, PNG or WebP image." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "That photo is too large. Please try again." };

  const bucket = process.env.R2_BUCKET;
  if (!bucket) return { error: "Storage bucket is not configured." };

  const body = Buffer.from(await file.arrayBuffer());
  const real = sniff(body);
  if (!real || real === "pdf") return { error: "That file doesn't look like a real photo." };
  const name = `${randomUUID()}.${real}`;
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: `products/${name}`,
      Body: body,
      ContentType: CONTENT_TYPES[real],
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  // Served through /media/products, which Vercel's CDN caches, so the bucket
  // (which also holds prescriptions) never has to be made public.
  return { url: `/media/products/${name}` };
}

export async function getProductImage(
  name: string,
): Promise<{ body: Uint8Array; contentType: string } | null> {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) return null;
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  try {
    const res = await getR2Client().send(
      new GetObjectCommand({ Bucket: bucket, Key: `products/${name}` }),
    );
    if (!res.Body) return null;
    return {
      body: await res.Body.transformToByteArray(),
      contentType: res.ContentType ?? CONTENT_TYPES[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}

/* ---------- Staff profile photos ---------- */

// Kept under staff/, which no public route serves. Only signed-in staff can
// see them, through /admin/avatars.
export const STAFF_AVATAR_KEY = /^staff\/[a-f0-9-]+\.(jpg|png|webp)$/i;

export const CUSTOMER_AVATAR_KEY = /^customers\/[a-f0-9-]+\.(jpg|png|webp)$/i;

export async function saveStaffAvatar(file: File) {
  return saveAvatar(file, "staff");
}

// Customer photos live under customers/, served by /account/photo only to that
// customer and to signed-in staff.
export async function saveCustomerAvatar(file: File) {
  return saveAvatar(file, "customers");
}

async function saveAvatar(
  file: File,
  folder: "staff" | "customers",
): Promise<{ key: string } | { error: string }> {
  if (!IMAGE_TYPES[file.type]) return { error: "Photo must be a JPG, PNG or WebP image." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "That photo is too large. Please try again." };
  const bucket = process.env.R2_BUCKET;
  if (!bucket) return { error: "Storage bucket is not configured." };

  const body = Buffer.from(await file.arrayBuffer());
  const real = sniff(body);
  if (!real || real === "pdf") return { error: "That file doesn't look like a real photo." };
  const key = `${folder}/${randomUUID()}.${real}`;
  await getR2Client().send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: CONTENT_TYPES[real] }),
  );
  return { key };
}

export async function getStaffAvatar(name: string) {
  return getAvatar(`staff/${name}`);
}

export async function getCustomerAvatar(name: string) {
  return getAvatar(`customers/${name}`);
}

async function getAvatar(
  key: string,
): Promise<{ body: Uint8Array; contentType: string } | null> {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) return null;
  if (!STAFF_AVATAR_KEY.test(key) && !CUSTOMER_AVATAR_KEY.test(key)) return null;
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  try {
    const res = await getR2Client().send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!res.Body) return null;
    return {
      body: await res.Body.transformToByteArray(),
      contentType: res.ContentType ?? CONTENT_TYPES[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}
