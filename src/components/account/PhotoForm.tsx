"use client";

import { useRef, useState } from "react";
import { removeCustomerPhoto, uploadCustomerPhoto } from "@/app/account/actions";
import { avatarUrl, initials } from "@/lib/avatar";
import { squareShrink } from "@/lib/squarePhoto";
import Spinner from "../Spinner";

// Profile photo for shoppers. Saves as soon as a photo is picked.
export default function PhotoForm({ name, initialKey }: { name: string; initialKey: string | null }) {
  const [key, setKey] = useState(initialKey ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const src = avatarUrl(key);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await squareShrink(file);
      const fd = new FormData();
      fd.set("file", new File([blob], "photo", { type: blob.type }));
      const res = await uploadCustomerPhoto(fd);
      if (res.error) setError(res.error);
      else if (res.key) setKey(res.key);
    } catch {
      setError("We couldn't read that photo. Please try another one.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    const res = await removeCustomerPhoto();
    if (res.error) setError(res.error);
    else setKey("");
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft text-xl font-semibold text-brand ring-1 ring-line">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Your profile photo" className="h-full w-full object-cover" />
        ) : (
          initials(name)
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
            <Spinner />
          </span>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => input.current?.click()}>
            {src ? "Change photo" : "Add a photo"}
          </button>
          {src && (
            <button type="button" className="btn btn-ghost text-muted" disabled={busy} onClick={onRemove}>
              Remove
            </button>
          )}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-700">{error}</p>
        ) : (
          <p className="text-xs text-muted">Only you and our staff can see it.</p>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
    </div>
  );
}
