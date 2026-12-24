const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP ?? "233597400872";

// The phone number people see, as +233 59 123 4567. A number with a digit missing
// can't be called, so the WhatsApp number is shown in its place.
export function displayPhone(phone: string | undefined, fallback: string) {
  const format = (value: string) => {
    const d = value.replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "233");
    return /^233\d{9}$/.test(d) ? `+233 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : null;
  };
  return format(phone ?? "") ?? format(fallback) ?? fallback;
}

export const config = {
  name: process.env.NEXT_PUBLIC_STORE_NAME ?? "Felduf Pharmacy Ltd",
  whatsapp,
  phone: displayPhone(process.env.NEXT_PUBLIC_PHONE, whatsapp),
  address: process.env.NEXT_PUBLIC_ADDRESS ?? "Offinso–Boamang, Ghana",
  email: process.env.NEXT_PUBLIC_EMAIL ?? "orders@example.com",
  // Social pages shown in the footer. Leave empty to hide one.
  social: {
    facebook: process.env.NEXT_PUBLIC_FACEBOOK ?? "",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM ?? "",
    tiktok: process.env.NEXT_PUBLIC_TIKTOK ?? "",
  },
  siteUrl: process.env.SITE_URL ?? "http://localhost:3000",
  podMaxMinor: Number(process.env.POD_MAX_MINOR ?? 50000),
  bank: {
    name: process.env.BANK_NAME ?? "",
    accountName: process.env.BANK_ACCOUNT_NAME ?? "",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER ?? "",
  },
};

export function whatsappLink(text: string) {
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}`;
}
