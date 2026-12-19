import { avatarUrl, initials } from "@/lib/avatar";

// A round staff photo, or their initials when there's no photo yet.
export default function Avatar({
  name,
  avatarKey,
  className = "h-10 w-10 text-sm",
}: {
  name: string;
  avatarKey?: string | null;
  className?: string;
}) {
  const src = avatarUrl(avatarKey);
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft font-semibold text-brand ring-1 ring-line ${className}`}
      aria-hidden
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
