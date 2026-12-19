import Link from "next/link";
import type { Post } from "@prisma/client";
import { MegaphoneIcon } from "./Icons";
import SafeImg from "./SafeImg";

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function PostCard({ post }: { post: Post }) {
  const promo = post.kind === "PROMO";
  return (
    <Link
      href={`/news/${post.slug}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-brand/40"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-felduf-gradient dark:bg-none dark:bg-[#363C47]">
        {post.imageUrl ? (
          <SafeImg
            src={post.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-felduf-gradient text-white/80 dark:bg-none dark:bg-[#363C47]">
            <MegaphoneIcon className="h-12 w-12" />
          </div>
        )}
        <span className={`badge absolute left-3 top-3 ${promo ? "bg-accent text-ink-fixed" : "bg-white text-[#1F6AD2]"}`}>
          {promo ? "Offer" : "News"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-muted">{fmtDate(post.publishedAt)}</p>
        <h3 className="mt-1 font-display text-xl font-semibold leading-snug">{post.title}</h3>
        {post.summary && <p className="mt-2 line-clamp-3 text-sm text-muted">{post.summary}</p>}
        <span className="mt-auto pt-4 text-sm font-semibold text-brand">Read more →</span>
      </div>
    </Link>
  );
}
