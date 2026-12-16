import { whatsappLink } from "@/lib/config";
import Icon from "./Icons";

export default function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink("Hello Felduf Pharmacy, I'd like some help with an order.")}
      target="_blank"
      rel="noopener"
      aria-label="Chat on WhatsApp"
      className="wa-float"
    >
      <Icon name="whatsapp" className="icon icon--light" />
      <span>WhatsApp</span>
    </a>
  );
}
