// Demo data so the site looks alive on first run. Safe to run more than once.
//   npm run db:seed
import { PrismaClient, type ProductKind } from "@prisma/client";
import { CATEGORIES } from "../src/lib/categories";

const db = new PrismaClient();

const months = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d;
};

async function main() {
  const cat: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { name: c.name, slug: c.slug, kind: c.kind, sortOrder: i },
    });
    cat[c.slug] = row.id;
  }

  const zones = [
    { name: "Zone A – City centre", feeMinor: 1500, freeOverMinor: 30000, sortOrder: 1 },
    { name: "Zone B – Greater city & suburbs", feeMinor: 3000, freeOverMinor: 50000, sortOrder: 2 },
    { name: "Zone C – Nearby towns", feeMinor: 6000, freeOverMinor: 100000, sortOrder: 3 },
  ];
  if ((await db.deliveryZone.count()) === 0) {
    await db.deliveryZone.createMany({ data: zones });
  }

  type Seed = {
    name: string; slug: string; kind: ProductKind; category: string;
    brand?: string; strength?: string; packSize?: string; price: number;
    rx?: boolean; quoteOnly?: boolean; warranty?: number;
    description: string; specs?: Record<string, string>;
    batches: { batchNo: string; qty: number; expiry?: Date; serial?: string }[];
  };

  const products: Seed[] = [
    { name: "Paracetamol Tablets", slug: "paracetamol-500mg", kind: "MEDICINE", category: "pain-management", brand: "PharmaCo", strength: "500mg", packSize: "Pack of 20 tablets", price: 6.5, description: "Relief from mild to moderate pain and fever. Always follow the dosage on the leaflet.", batches: [{ batchNo: "PC-2411", qty: 120, expiry: months(14) }, { batchNo: "PC-2503", qty: 200, expiry: months(22) }] },
    { name: "Ibuprofen Tablets", slug: "ibuprofen-400mg", kind: "MEDICINE", category: "pain-management", brand: "PharmaCo", strength: "400mg", packSize: "Pack of 24 tablets", price: 14, description: "Anti-inflammatory pain relief. Take with food.", batches: [{ batchNo: "IB-2502", qty: 80, expiry: months(18) }] },
    { name: "Amoxicillin Capsules", slug: "amoxicillin-500mg", kind: "MEDICINE", category: "cough-cold-flu", brand: "MediGen", strength: "500mg", packSize: "Box of 21 capsules", price: 38, rx: true, description: "Antibiotic for bacterial infections. Prescription required.", batches: [{ batchNo: "AM-2410", qty: 40, expiry: months(10) }, { batchNo: "AM-2506", qty: 60, expiry: months(20) }] },
    { name: "Vitamin C Effervescent", slug: "vitamin-c-1000mg", kind: "MEDICINE", category: "vitamins-supplements", brand: "VitaWell", strength: "1000mg", packSize: "Tube of 20 tablets", price: 28, description: "Daily immune support in a refreshing orange flavour.", batches: [{ batchNo: "VC-2412", qty: 90, expiry: months(16) }] },
    { name: "Multivitamin Adult", slug: "multivitamin-adult", kind: "MEDICINE", category: "vitamins-supplements", brand: "VitaWell", packSize: "Bottle of 60 tablets", price: 55, description: "Complete daily multivitamin and mineral formula.", batches: [{ batchNo: "MV-2501", qty: 3, expiry: months(2) }, { batchNo: "MV-2507", qty: 50, expiry: months(24) }] },
    { name: "Metformin Tablets", slug: "metformin-500mg", kind: "MEDICINE", category: "diet-fitness", brand: "MediGen", strength: "500mg", packSize: "Box of 60 tablets", price: 32, rx: true, description: "Used in the management of type 2 diabetes. Prescription required.", batches: [{ batchNo: "MF-2503", qty: 70, expiry: months(19) }] },
    { name: "Blood Glucose Test Strips", slug: "glucose-test-strips", kind: "MEDICINE", category: "medical-devices", brand: "GlucoCheck", packSize: "Box of 50 strips", price: 120, description: "Test strips compatible with GlucoCheck meters.", batches: [{ batchNo: "GS-2504", qty: 35, expiry: months(12) }] },
    { name: "Digital Blood Pressure Monitor", slug: "digital-bp-monitor", kind: "EQUIPMENT", category: "medical-devices", brand: "CardioSense", price: 350, warranty: 12, description: "Upper-arm automatic blood pressure monitor with large display and memory for two users.", specs: { Display: "Large LCD", Memory: "2 × 90 readings", Power: "4 × AA or USB", Cuff: "22–42 cm" }, batches: [{ batchNo: "BP-2025-A", qty: 12 }] },
    { name: "Oxygen Concentrator 5L", slug: "oxygen-concentrator-5l", kind: "EQUIPMENT", category: "medical-devices", brand: "OxyLife", price: 6800, warranty: 24, description: "Continuous-flow oxygen concentrator for home and clinic use. Quiet operation.", specs: { "Flow rate": "0.5–5 L/min", Purity: "93% ± 3%", Power: "220V / 50Hz", Noise: "< 45 dB", Weight: "14 kg" }, batches: [{ batchNo: "OC-2025-B", qty: 4, serial: "OL5-00421…00424" }] },
    { name: "Patient Monitor – 5 Parameter", slug: "patient-monitor-5-parameter", kind: "EQUIPMENT", category: "medical-devices", brand: "VitalView", price: 0, quoteOnly: true, warranty: 24, description: "Bedside monitor for ECG, SpO₂, NIBP, temperature and respiration. Ideal for wards and theatres. Contact us for hospital pricing.", specs: { Screen: "12.1″ colour TFT", Parameters: "ECG, SpO₂, NIBP, TEMP, RESP", Battery: "Up to 4 hours", Alarms: "Audio + visual" }, batches: [{ batchNo: "PM-2025-C", qty: 6 }] },
    { name: "Electric Hospital Bed (3-function)", slug: "electric-hospital-bed-3-function", kind: "EQUIPMENT", category: "medical-devices", brand: "CareBed", price: 0, quoteOnly: true, warranty: 18, description: "Three-function electric bed with side rails, castors and mattress. Bulk and hospital orders welcome.", specs: { Functions: "Back, knee, height", "Safe working load": "250 kg", Frame: "Powder-coated steel", Rails: "Fold-down, both sides" }, batches: [{ batchNo: "HB-2025-D", qty: 10 }] },
    { name: "Pulse Oximeter (Fingertip)", slug: "pulse-oximeter-fingertip", kind: "EQUIPMENT", category: "medical-devices", brand: "CardioSense", price: 120, warranty: 6, description: "Quick SpO₂ and pulse rate readings with an OLED display.", specs: { Display: "OLED", Range: "SpO₂ 70–100%", Power: "2 × AAA" }, batches: [{ batchNo: "PO-2025-E", qty: 40 }] },
  ];

  for (const p of products) {
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        name: p.name,
        slug: p.slug,
        kind: p.kind,
        categoryId: cat[p.category],
        brand: p.brand,
        strength: p.strength,
        packSize: p.packSize,
        priceMinor: Math.round(p.price * 100),
        requiresPrescription: p.rx ?? false,
        quoteOnly: p.quoteOnly ?? false,
        warrantyMonths: p.warranty,
        description: p.description,
        specs: p.specs,
      },
    });
    if ((await db.batch.count({ where: { productId: product.id } })) === 0) {
      await db.batch.createMany({
        data: p.batches.map((b) => ({
          productId: product.id,
          batchNo: b.batchNo,
          serialNo: b.serial,
          quantity: b.qty,
          expiryDate: b.expiry,
        })),
      });
    }
  }

  if ((await db.post.count()) === 0) {
    const inTwoWeeks = new Date();
    inTwoWeeks.setDate(inTwoWeeks.getDate() + 14);
    await db.post.createMany({
      data: [
        {
          kind: "PROMO",
          title: "Christmas offers on medicines and wellness",
          slug: "christmas-offers",
          summary: "Special prices on vitamins, pain relief and baby care. While stock lasts.",
          body: "This is sample text. Edit or delete it in the admin area under News & promos.\n\nOrder online, pay by mobile money or card, and we deliver to your door.",
          ctaLabel: "Shop now",
          ctaUrl: "/shop?kind=MEDICINE",
          published: true,
          showBanner: true,
          endsAt: inTwoWeeks,
        },
        {
          kind: "NEWS",
          title: "Order online, we deliver to your door",
          slug: "now-delivering",
          summary: "You can now order medicines and medical equipment on our website and pay securely online.",
          body: "This is sample text. Replace it with your own news from the admin area.",
          published: true,
        },
      ],
    });
  }

  console.log("Seeded categories, delivery zones, products and sample news.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
