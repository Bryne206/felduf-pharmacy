import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAbout } from "@/lib/site";
import ImageUploader from "@/components/ImageUploader";
import SubmitButton from "@/components/SubmitButton";
import { saveAbout } from "../../actions";

export const metadata = { title: "About us" };

export default async function AdminAboutPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;
  const about = await getAbout();
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">About us</h1>
        <p className="mt-1 text-sm text-muted">
          Shown on the home page and on the <Link href="/about" target="_blank" className="text-brand underline">About us page</Link>.
        </p>
      </div>
      {saved && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved. The website shows it now.</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Please fill in the title and short summary.</p>}

      <form action={saveAbout} className="card space-y-5 p-4 sm:p-5">
        <div>
          <span className="label">Background photo</span>
          <p className="mb-2 text-xs text-muted">A wide photo works best, for example your shop front or your team. Text is placed over the left side.</p>
          <ImageUploader name="imageUrl" defaultValue={about.imageUrl} maxSide={1920} />
        </div>
        <div>
          <label className="label" htmlFor="title">Heading</label>
          <input id="title" name="title" required maxLength={120} defaultValue={about.title} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="summary">Short summary (home page)</label>
          <textarea id="summary" name="summary" required rows={3} maxLength={400} defaultValue={about.summary} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="body">Full story (About us page)</label>
          <textarea id="body" name="body" rows={10} maxLength={6000} defaultValue={about.body} className="input" />
          <p className="mt-1 text-xs text-muted">Leave an empty line between paragraphs.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="showOnHome" defaultChecked={about.showOnHome} className="h-5 w-5 accent-brand" />
          Show the About us section on the home page
        </label>
        <SubmitButton className="btn btn-primary">Save</SubmitButton>
      </form>
    </div>
  );
}
