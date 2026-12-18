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

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing R2 environment variables.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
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

  const key = `prescriptions/${randomUUID()}.${ext}`;
  const body = Buffer.from(await file.arrayBuffer());

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: file.type,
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

  const name = `${randomUUID()}.${ext}`;
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: `products/${name}`,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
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
