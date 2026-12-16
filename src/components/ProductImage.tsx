// Shows the product photo if `imageUrl` is set, otherwise a plain placeholder.
// To swap images later: put files in /public/images and set imageUrl to
// "/images/your-file.webp" (or any full https:// URL) in the admin.
export default function ProductImage({
  src,
  alt,
  kind,
  className = "",
}: {
  src?: string | null;
  alt: string;
  kind: "MEDICINE" | "EQUIPMENT";
  className?: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} loading="lazy" className={`product-image ${className}`.trim()} />
    );
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`product-image product-image--empty ${className}`.trim()}
    >
      <strong>{kind === "MEDICINE" ? "Medicine" : "Equipment"}</strong>
      <span>Photo coming soon</span>
    </div>
  );
}
