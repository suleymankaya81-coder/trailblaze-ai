import { PARTNER_GROUPS, type LegalLocale } from "@/lib/legal/partners";

/** The same partner and network names on the English and German legal pages. */
export function PartnerList({ locale }: { locale: LegalLocale }) {
  return (
    <ul>
      {PARTNER_GROUPS.map((g) => (
        <li key={g.id}>
          <strong>{g.label[locale]}:</strong> {g.brands.join(", ")}
        </li>
      ))}
    </ul>
  );
}
