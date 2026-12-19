import Link from "next/link";
import { getAbout, safeImageUrl } from "@/lib/site";
import SafeImg from "@/components/SafeImg";

// "About us" band on the home page: a photo in the background with the text on top.
// Text and photo are edited in the admin under "About us".
export default async function AboutSection() {
  const about = await getAbout();
  if (!about.showOnHome) return null;
  const img = safeImageUrl(about.imageUrl);
  return (
    <section className="container-page py-10 sm:py-14" aria-labelledby="about-heading">
      <div className="relative overflow-hidden rounded-3xl bg-ink-fixed text-white dark:bg-[#363C47] dark:ring-1 dark:ring-white/10">
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <SafeImg src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/45 to-transparent" />
        <div className="relative max-w-2xl p-6 [text-shadow:0_1px_3px_rgb(0_0_0/0.55)] sm:p-12">
          <p className="text-sm font-medium text-sky-300 dark:text-[#A9C8EC]">About us</p>
          <h2 id="about-heading" className="mt-2 text-2xl font-semibold sm:text-4xl">{about.title}</h2>
          <p className="mt-4 leading-relaxed text-slate-200">{about.summary}</p>
          <Link href="/about" className="btn mt-7 bg-white text-ink-fixed [text-shadow:none] hover:bg-[#E4F0FD]">
            Read more about us
          </Link>
        </div>
      </div>
    </section>
  );
}
