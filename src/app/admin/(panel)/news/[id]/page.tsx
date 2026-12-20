import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import ImageUploader from "@/components/ImageUploader";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { deletePost, savePost } from "../../../actions";

const dateValue = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

export default async function AdminPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { saved, error } = await searchParams;
  const isNew = id === "new";
  const post = isNew ? null : await db.post.findUnique({ where: { id } });
  if (!isNew && !post) notFound();

  const save = savePost.bind(null, isNew ? null : id);

  return (
    <div className="space-y-4">
      <Link href="/admin/news" className="text-sm text-muted hover:text-brand">Back to posts</Link>
      <h1 className="text-2xl font-semibold">{isNew ? "New post" : post!.title}</h1>

      {saved && (
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
          Saved.{" "}
          {post?.published && (
            <Link href={`/news/${post.slug}`} className="font-semibold underline" target="_blank">View on the website</Link>
          )}
        </p>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error === "slug" ? "Could not save — that URL name is already used by another post." : "Please enter a title."}
        </p>
      )}

      <form action={save} className="card grid gap-5 p-4 sm:p-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="kind">Type</label>
          <select id="kind" name="kind" defaultValue={post?.kind ?? "NEWS"} className="input">
            <option value="NEWS">News</option>
            <option value="PROMO">Promo / offer</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="slug">URL name (optional)</label>
          <input id="slug" name="slug" defaultValue={post?.slug ?? ""} className="input" placeholder="auto from title" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" required defaultValue={post?.title} className="input" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="summary">Short summary (shown on cards and the banner, max 240 characters)</label>
          <input id="summary" name="summary" maxLength={240} defaultValue={post?.summary} className="input" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="body">Full text (leave a blank line between paragraphs)</label>
          <textarea id="body" name="body" rows={8} defaultValue={post?.body} className="input" />
        </div>
        <div className="md:col-span-2">
          <span className="label">Photo (optional)</span>
          <ImageUploader name="imageUrl" defaultValue={post?.imageUrl ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="ctaLabel">Button text (optional)</label>
          <input id="ctaLabel" name="ctaLabel" defaultValue={post?.ctaLabel ?? ""} className="input" placeholder="Shop now" />
        </div>
        <div>
          <label className="label" htmlFor="ctaUrl">Button link (optional)</label>
          <input id="ctaUrl" name="ctaUrl" defaultValue={post?.ctaUrl ?? ""} className="input" placeholder="/shop?kind=MEDICINE" />
        </div>
        <div>
          <label className="label" htmlFor="startsAt">Show from (optional)</label>
          <input id="startsAt" name="startsAt" type="date" defaultValue={dateValue(post?.startsAt)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="endsAt">Show until (optional, promos)</label>
          <input id="endsAt" name="endsAt" type="date" defaultValue={dateValue(post?.endsAt)} className="input" />
        </div>
        <div className="flex flex-wrap gap-4 md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="published" defaultChecked={post?.published ?? false} className="accent-brand" /> Published (visible on the website)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="showBanner" defaultChecked={post?.showBanner} className="accent-brand" /> Show in top banner
          </label>
        </div>
        <div className="md:col-span-2">
          <SubmitButton className="btn btn-primary">{isNew ? "Create post" : "Save changes"}</SubmitButton>
        </div>
      </form>

      {post && (
        <form action={deletePost.bind(null, post.id)} className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">Delete this post permanently. This cannot be undone.</p>
          <SubmitButton className="btn btn-danger" confirm="Delete this post permanently?">Delete post</SubmitButton>
        </form>
      )}
    </div>
  );
}
