// Icons are plain image files, not code.
//
// To change an icon, download one (SVG is best) and save it over the file in
// public/icons/ with the SAME name. The site uses only these two:
//
//   public/icons/cart.svg       shown in the header next to "Cart"
//   public/icons/whatsapp.svg   shown on the WhatsApp buttons
//
// To use an icon somewhere new, drop "myicon.svg" into public/icons/ and write
//   <Icon name="myicon" />
export default function Icon({
  name,
  className = "icon",
}: {
  name: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/icons/${name}.svg`} alt="" width={20} height={20} className={className} />
  );
}

export { Icon };
