/**
 * Partners and networks named on the legal pages (privacy, affiliate disclosure), in both languages.
 * Only partners with a real affiliate configuration (classes A/B in partnerRegistry.ts) belong here;
 * legalPages.test.ts checks that and that the English and German pages print the same names.
 */
export type LegalLocale = "en" | "de";

export const PARTNER_GROUPS: { id: string; label: Record<LegalLocale, string>; brands: string[] }[] = [
  { id: "webjet", label: { en: "Webjet Group programme", de: "Webjet-Group-Programm" }, brands: ["Motorhome Republic", "Airport Rentals"] },
  { id: "expedia", label: { en: "Expedia Group Travel Creator Program", de: "Expedia Group Travel Creator Program" }, brands: ["Vrbo", "Expedia"] },
  { id: "awin", label: { en: "Awin", de: "Awin" }, brands: ["Campspot", "RoverPass", "Harvest Hosts", "ROCKBROS", "WILDGUARDER"] },
  { id: "travelpayouts", label: { en: "Travelpayouts", de: "Travelpayouts" }, brands: ["Aviasales", "Airalo", "EKTA", "Radical Storage", "Klook", "Tiqets", "Go City"] },
  { id: "direct", label: { en: "Direct partner links", de: "Direkte Partnerlinks" }, brands: ["Viator"] },
];

export const LEGAL_PARTNER_NAMES = PARTNER_GROUPS.flatMap((g) => g.brands);
