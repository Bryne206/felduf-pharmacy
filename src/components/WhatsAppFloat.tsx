import { whatsappLink } from "@/lib/config";

export default function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink("Hello Felduf Pharmacy, I'd like some help with an order.")}
      target="_blank"
      rel="noopener"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-4 right-4 z-40 grid h-12 w-12 place-items-center rounded-full shadow-lg shadow-black/25 transition hover:scale-105 sm:bottom-5 sm:right-5 sm:h-14 sm:w-14"
    >
      <img
        src="/icons/whatsapp.svg"
        alt="WhatsApp"
        className="h-full w-full object-contain"
      />
    </a>
  );
}
