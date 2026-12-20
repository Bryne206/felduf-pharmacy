import { EquipmentIcon, PillIcon } from "../Icons";

// Line drawing shown in a category's circle until staff upload a picture for it.
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

const PATHS: Record<string, React.ReactNode> = {
  "pain-management": (
    <>
      <path d="M10.5 20.5a5 5 0 0 1-7-7l9-9a5 5 0 0 1 7 7z" />
      <path d="m8.5 8.5 7 7" />
    </>
  ),
  "first-aid": (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 10.5v6M9 13.5h6" />
    </>
  ),
  "personal-skin-care": (
    <>
      <path d="M9 3h6v3H9zM8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9z" />
      <path d="M7 12h10" />
    </>
  ),
  "stomach-care": (
    <path d="M9 3v4c0 2-3 2.5-3 6a6 6 0 0 0 6 6c3 0 6-2 6-5.5 0-2.5-2-3.5-4-3.5-1.5 0-2-1-2-2.5V3" />
  ),
  "eyes-ears-nose-care": (
    <>
      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  "beauty-health": (
    <>
      <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" />
      <path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" />
    </>
  ),
  "vitamins-supplements": (
    <>
      <path d="M8 3h8v3H8zM7 6h10v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" />
      <path d="M10 13h4M12 11v4" />
    </>
  ),
  "diet-fitness": (
    <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />
  ),
  "herbal-natural-products": (
    <>
      <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" />
      <path d="M5 19 13 11" />
    </>
  ),
  "cough-cold-flu": (
    <>
      <path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z" />
      <path d="M12 9v7" />
    </>
  ),
  "sexual-health": (
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  ),
  "oral-dental-care": (
    <path d="M12 5.5C10.5 4 7 3.5 5.5 5.5S4.5 11 6 13c1 1.5 1 7 2.5 7s1.5-4.5 3.5-4.5 2 4.5 3.5 4.5 1.5-5.5 2.5-7c1.5-2 2-5.5.5-7.5S13.5 4 12 5.5z" />
  ),
};

export default function CategoryIcon({
  slug,
  kind,
  className,
}: {
  slug: string;
  kind: "MEDICINE" | "EQUIPMENT";
  className?: string;
}) {
  const drawing = PATHS[slug];
  if (drawing) return <svg {...base} className={className}>{drawing}</svg>;
  return kind === "EQUIPMENT" ? <EquipmentIcon className={className} /> : <PillIcon className={className} />;
}
