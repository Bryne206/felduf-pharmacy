"use client";

import { useRef, useState } from "react";
import { uploadAvatar } from "@/app/admin/actions";
import { avatarUrl, initials } from "@/lib/avatar";
import SubmitButton from "../SubmitButton";
import Spinner from "../Spinner";

const SIDE = 512;

// Crops the middle square of a photo and shrinks it, in the browser, before upload.
async function squareShrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = await createImageBitmap(file);
  }
  const crop = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(SIDE, crop);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, out, out);
  ctx.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, out, out);
  bitmap.close();
  const toBlob = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg"); // older Safari
  if (!blob) throw new Error("no blob");
  return blob;
}

export type ProfileValues = {
  name: string;
  avatarKey: string | null;
  jobTitle: string | null;
  phone: string | null;
  bio: string | null;
};

export default function ProfileForm({
  action,
  initial,
}: {
  action: (formData: FormData) => void | Promise<void>;
  initial: ProfileValues;
}) {
  const [key, setKey] = useState(initial.avatarKey ?? "");
  const [name, setName] = useState(initial.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const src = avatarUrl(key);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await squareShrink(file);
      const fd = new FormData();
      fd.set("file", new File([blob], "avatar", { type: blob.type }));
      const res = await uploadAvatar(fd);
      if (res.error) setError(res.error);
      else if (res.key) setKey(res.key);
    } catch {
      setError("We couldn't read that photo. Please try another one.");
    } finally {
      setBusy(false);
      if (camera.current) camera.current.value = "";
      if (gallery.current) gallery.current.value = "";
    }
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="avatarKey" value={key} />
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft text-2xl font-semibold text-brand ring-1 ring-line">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="Profile photo" className="h-full w-full object-cover" />
          ) : (
            initials(name)
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
              <Spinner />
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => camera.current?.click()}>
            Take photo
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => gallery.current?.click()}>
            {src ? "Change photo" : "Choose photo"}
          </button>
          {src && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setKey("")}>
              Remove
            </button>
          )}
        </div>
      </div>
      {/* "capture" opens the front camera on phones; the other button opens the gallery */}
      <input ref={camera} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="p-name">Name</label>
          <input id="p-name" name="name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="p-title">Job title</label>
          <input id="p-title" name="jobTitle" maxLength={60} defaultValue={initial.jobTitle ?? ""} placeholder="Pharmacist, cashier, delivery…" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="p-phone">Phone</label>
          <input id="p-phone" name="phone" type="tel" maxLength={30} defaultValue={initial.phone ?? ""} placeholder="024 000 0000" autoComplete="tel" className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="p-bio">About</label>
        <textarea id="p-bio" name="bio" rows={3} maxLength={500} defaultValue={initial.bio ?? ""} placeholder="Working days, shift, anything the team should know" className="input" />
      </div>
      <SubmitButton className="btn btn-primary">{busy ? "Wait for the photo…" : "Save profile"}</SubmitButton>
    </form>
  );
}
