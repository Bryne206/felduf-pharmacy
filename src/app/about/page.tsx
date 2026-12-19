import Link from "next/link";
import type { Metadata } from "next";
import { getAbout, safeImageUrl } from "@/lib/site";
import { config, whatsappLink } from "@/lib/config";
import SafeImg from "@/components/SafeImg";
import BackBar from "@/components/BackBar";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAbout();
  return { title: "About us", description: about.summary.slice(0, 155) };
}

export default async function AboutPage() {
  const about = await getAbout();
  const img = safeImageUrl(about.imageUrl);
  const paragraphs = about.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <section className="relative overflow-hidden bg-ink-fixed text-white dark:bg-[#363C47]">
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <SafeImg src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/45 to-transparent" />
        <div className="container-page relative pb-20 pt-6 [text-shadow:0_1px_3px_rgb(0_0_0/0.55)] sm:pb-28">
          <BackBar tone="light" crumbs={[{ label: "Home", href: "/" }, { label: "About us" }]} className="mb-14 [text-shadow:none] sm:mb-20" />
          <p className="text-sm font-medium text-sky-300 dark:text-[#A9C8EC]">About us</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{about.title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-200">{about.summary}</p>
        </div>
      </section>

      <section className="container-page max-w-3xl py-12 sm:py-16">
        <div className="space-y-5 text-lg leading-relaxed">
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">{p}</p>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">Shop now</Link>
          <a href={whatsappLink(`Hello ${config.name}, I have a question.`)} target="_blank" rel="noopener" className="btn btn-whatsapp">
            Chat on WhatsApp
          </a>
        </div>
        <p className="mt-8 text-sm text-muted">{config.address} · {config.phone}</p>
      </section>
    </>
  );
}
