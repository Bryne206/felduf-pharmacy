"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/app/admin/actions";
import Spinner from "./Spinner";

const MAX_SIDE = 1200; // default longest edge in pixels: sharp on a phone, small in size

// Shrinks a photo in the browser before it is sent anywhere.
async function shrink(file: File, maxSide = MAX_SIDE): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = await createImageBitmap(file);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.82));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg"); // older Safari
  if (!blob) throw new Error("no blob");
  return blob;
}

export default function ImageUploader({
  name,
  defaultValue = "",
  maxSide,
  round = false,
}: {
  name: string;
  defaultValue?: string;
  // Wider for banner and background photos.
  maxSide?: number;
  // Round preview, for pictures shown in a circle (categories).
  round?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await shrink(file, maxSide);
      const fd = new FormData();
      fd.set("file", new File([blob], "photo", { type: blob.type }));
      const res = await uploadImage(fd);
      if (res.error) setError(res.error);
      else if (res.url) setUrl(res.url);
    } catch {
      setError("We couldn't read that photo. Please try another one.");
    } finally {
      setBusy(false);
      if (camera.current) camera.current.value = "";
      if (gallery.current) gallery.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div className={`grid h-24 w-24 shrink-0 place-items-center overflow-hidden ${round ? "rounded-full" : "rounded-xl"} border border-line bg-brand-soft text-xs text-muted`}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            "No photo"
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => camera.current?.click()}>
            {busy && <Spinner />}
            {busy ? "Saving…" : "Take photo"}
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => gallery.current?.click()}>
            Choose from gallery
          </button>
          {url && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setUrl("")}>
              Remove
            </button>
          )}
        </div>
      </div>

      {/* "capture" opens the camera on phones; the other button opens the gallery */}
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <details className="text-sm text-muted">
        <summary className="cursor-pointer">Or paste an image link</summary>
        <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="input mt-2" placeholder="/products/photo.jpg or https://…" />
      </details>
      {/* Keeps the value in the form even while the link box is closed */}
      {!url && <input type="hidden" name={name} value="" />}
    </div>
  );
}
