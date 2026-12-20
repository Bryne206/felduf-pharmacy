// The shop's categories, in the order Felix wants them shown. Used by the seed
// and by scripts/reset-categories.ts. Staff can add, rename and re-picture
// categories in admin > Categories later; this list is only the starting point.
export type CategoryDef = { name: string; slug: string; kind: "MEDICINE" | "EQUIPMENT" };

export const CATEGORIES: CategoryDef[] = [
  { name: "Pain Management", slug: "pain-management", kind: "MEDICINE" },
  { name: "First Aid", slug: "first-aid", kind: "MEDICINE" },
  { name: "Personal Skin Care", slug: "personal-skin-care", kind: "MEDICINE" },
  { name: "Stomach Care", slug: "stomach-care", kind: "MEDICINE" },
  { name: "Eyes, Ears & Nose Care", slug: "eyes-ears-nose-care", kind: "MEDICINE" },
  { name: "Beauty & Health", slug: "beauty-health", kind: "MEDICINE" },
  { name: "Vitamins & Supplements", slug: "vitamins-supplements", kind: "MEDICINE" },
  { name: "Diet & Fitness", slug: "diet-fitness", kind: "MEDICINE" },
  { name: "Herbal & Natural Products", slug: "herbal-natural-products", kind: "MEDICINE" },
  { name: "Cough, Cold & Flu", slug: "cough-cold-flu", kind: "MEDICINE" },
  { name: "Sexual Health", slug: "sexual-health", kind: "MEDICINE" },
  { name: "Oral & Dental Care", slug: "oral-dental-care", kind: "MEDICINE" },
  { name: "Medical Devices", slug: "medical-devices", kind: "EQUIPMENT" },
];

type ProductInfo = { name: string; description: string; kind: "MEDICINE" | "EQUIPMENT"; oldCategory: string };

// Words in a product's name (checked first) or description that point to a
// category. First match wins, so the more specific groups come first. Plurals
// ("drops", "lozenges") match too.
const WORDS: [string, string][] = [
  ["medical-devices", "monitor|oximeter|thermometer|nebuli[sz]er|concentrator|ultrasound|probe|glucometer|test strip|lancet|wheelchair|stethoscope|blood pressure"],
  ["first-aid", "plaster|bandage|gauze|antiseptic|first aid|wound|dressing|cotton wool|methylated spirit|burn"],
  ["oral-dental-care", "tooth|teeth|toothpaste|toothbrush|mouthwash|mouth wash|dental|floss"],
  ["eyes-ears-nose-care", "eye|ear|nasal|nose"],
  ["cough-cold-flu", "cough|cold|flu|catarrh|lozenge|sore throat|decongestant|expectorant|antibiotic|amoxicillin|amoxiclav|augmentin|azithromycin"],
  ["sexual-health", "condom|lubricant|pregnancy test|ovulation|contraceptive|sexual|libido|erectile|sildenafil|tadalafil|confido"],
  ["stomach-care", "antacid|stomach|ulcer|heartburn|indigestion|laxative|diarrhoea|diarrhea|oral rehydration|digestive|omeprazole|gaviscon|constipation"],
  ["herbal-natural-products", "herbal|bitter|ginger|garlic|moringa|neem|honey"],
  ["beauty-health", "collagen|hair|nail|beauty|biotin"],
  ["personal-skin-care", "skin|cream|lotion|soap|sunscreen|moisturi[sz]er|ointment|acne|eczema"],
  ["diet-fitness", "protein|whey|weight loss|slimming|fitness|diet|metformin|diabetes|diabetic"],
  ["vitamins-supplements", "vitamin|multivitamin|supplement|probiotic|omega|zinc|iron|calcium|magnesium|folic"],
  ["pain-management", "pain|paracetamol|ibuprofen|diclofenac|aspirin|analgesic|headache|fever|muscle|joint"],
];
const RULES: [string, RegExp][] = WORDS.map(([slug, w]) => [slug, new RegExp(`\\b(?:${w})(?:s|es)?\\b`, "i")]);

// Where a product's old category sends it when no word above matches.
const FROM_OLD: Record<string, string> = {
  "pain-fever": "pain-management",
  vitamins: "vitamins-supplements",
  antibiotics: "cough-cold-flu",
  "diabetes-care": "diet-fitness",
  diagnostics: "medical-devices",
  respiratory: "medical-devices",
  "patient-monitoring": "medical-devices",
  "hospital-furniture": "medical-devices",
};

export function pickCategory(p: ProductInfo): string {
  if (p.kind === "EQUIPMENT") return "medical-devices";
  if (CATEGORIES.some((c) => c.slug === p.oldCategory)) return p.oldCategory;
  for (const text of [p.name, p.description]) {
    for (const [slug, re] of RULES) if (re.test(text)) return slug;
  }
  return FROM_OLD[p.oldCategory] ?? "vitamins-supplements";
}
