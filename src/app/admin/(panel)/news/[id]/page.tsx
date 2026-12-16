import Link from "next/link";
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
  const { id } = await params;
  const { saved, error } = await searchParams;
  const isNew = id === "new";
  const post = isNew ? null : await db.post.findUnique({ where: { id } });
  if (!isNew && !post) notFound();

  const save = savePost.bind(null, isNew ? null : id);

  return (
    <div className="admin-stack">
      <Link href="/admin/news" className="back-link">All posts</Link>
      <h1>{isNew ? "New post" : post!.title}</h1>

      {saved && (
        <p className="notice notice--ok">
          Saved.{" "}
          {post?.published && (
            <Link href={`/news/${post.slug}`} className="text-link" target="_blank">View on the website</Link>
          )}
        </p>
      )}
      {error && (
        <p className="notice notice--danger">
          {error === "slug" ? "Could not save — that URL name is already used by another post." : "Please enter a title."}
        </p>
      )}

      <form action={save} className="box form-grid form-grid--2">
        <div className="field">
          <label className="label" htmlFor="kind">Type</label>
          <select id="kind" name="kind" defaultValue={post?.kind ?? "NEWS"} className="input">
            <option value="NEWS">News</option>
            <option value="PROMO">Promo / offer</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="slug">URL name (optional)</label>
          <input id="slug" name="slug" defaultValue={post?.slug ?? ""} className="input" placeholder="auto from title" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" required defaultValue={post?.title} className="input" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="summary">Short summary (shown on cards and the banner, max 240 characters)</label>
          <input id="summary" name="summary" maxLength={240} defaultValue={post?.summary} className="input" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="body">Full text (leave a blank line between paragraphs)</label>
          <textarea id="body" name="body" rows={8} defaultValue={post?.body} className="input" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="imageUrl">Image URL (optional)</label>
          <input id="imageUrl" name="imageUrl" defaultValue={post?.imageUrl ?? ""} className="input" placeholder="/images/christmas.webp or https://…" />
        </div>
        <div className="field">
          <label className="label" htmlFor="ctaLabel">Button text (optional)</label>
          <input id="ctaLabel" name="ctaLabel" defaultValue={post?.ctaLabel ?? ""} className="input" placeholder="Shop now" />
        </div>
        <div className="field">
          <label className="label" htmlFor="ctaUrl">Button link (optional)</label>
          <input id="ctaUrl" name="ctaUrl" defaultValue={post?.ctaUrl ?? ""} className="input" placeholder="/shop?kind=MEDICINE" />
        </div>
        <div className="field">
          <label className="label" htmlFor="startsAt">Show from (optional)</label>
          <input id="startsAt" name="startsAt" type="date" defaultValue={dateValue(post?.startsAt)} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="endsAt">Show until (optional, promos)</label>
          <input id="endsAt" name="endsAt" type="date" defaultValue={dateValue(post?.endsAt)} className="input" />
        </div>
        <div className="checks span-2">
          <label className="check">
            <input type="checkbox" name="published" defaultChecked={post?.published ?? false} /> Published (visible on the website)
          </label>
          <label className="check">
            <input type="checkbox" name="showBanner" defaultChecked={post?.showBanner} /> Show in top banner
          </label>
        </div>
        <div className="span-2">
          <button className="btn btn--primary">{isNew ? "Create post" : "Save changes"}</button>
        </div>
      </form>

      {post && (
        <form action={deletePost.bind(null, post.id)} className="delete-box">
          <p className="muted small">Delete this post permanently. This cannot be undone.</p>
          <button className="btn btn--danger">Delete post</button>
        </form>
      )}
    </div>
  );
}
