export const config = {
  name: process.env.NEXT_PUBLIC_STORE_NAME ?? "Felduf Pharmacy Ltd",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "233597400872",
  phone: process.env.NEXT_PUBLIC_PHONE ?? "+233 59 740 0872",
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
