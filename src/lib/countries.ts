export const COUNTRY_ENTRIES: readonly { code: string; name: string }[] = [
  { code: "IN", name: "India" },
  { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" },
  { code: "BH", name: "Bahrain" },
  { code: "BD", name: "Bangladesh" },
  { code: "BE", name: "Belgium" },
  { code: "BT", name: "Bhutan" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "CN", name: "China" },
  { code: "DK", name: "Denmark" },
  { code: "EG", name: "Egypt" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "GR", name: "Greece" },
  { code: "HK", name: "Hong Kong" },
  { code: "ID", name: "Indonesia" },
  { code: "IE", name: "Ireland" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "KE", name: "Kenya" },
  { code: "KW", name: "Kuwait" },
  { code: "MY", name: "Malaysia" },
  { code: "MV", name: "Maldives" },
  { code: "MU", name: "Mauritius" },
  { code: "MX", name: "Mexico" },
  { code: "NP", name: "Nepal" },
  { code: "NL", name: "Netherlands" },
  { code: "NZ", name: "New Zealand" },
  { code: "NG", name: "Nigeria" },
  { code: "NO", name: "Norway" },
  { code: "OM", name: "Oman" },
  { code: "PH", name: "Philippines" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "QA", name: "Qatar" },
  { code: "RU", name: "Russia" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "SG", name: "Singapore" },
  { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "LK", name: "Sri Lanka" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "TW", name: "Taiwan" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Turkey" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "VN", name: "Vietnam" },
];

export const COUNTRIES: readonly string[] = COUNTRY_ENTRIES.map(entry => entry.name);

const NAME_TO_CODE = new Map(COUNTRY_ENTRIES.map(entry => [entry.name.toLowerCase(), entry.code]));
const CODE_TO_NAME = new Map(COUNTRY_ENTRIES.map(entry => [entry.code.toLowerCase(), entry.name]));

/** Convert a country name or ISO code into the uppercase ISO-3166-1 alpha-2 code expected by shipping zones. */
export function toCountryCode(value?: string | null): string {
  const trimmed = value?.trim() || "";
  if (!trimmed) return "IN";
  const byName = NAME_TO_CODE.get(trimmed.toLowerCase());
  if (byName) return byName;
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  return trimmed.toUpperCase();
}

/** Convert an ISO code back into a readable country name for display/dropdowns. */
export function toCountryName(value?: string | null): string {
  const trimmed = value?.trim() || "";
  if (!trimmed) return "India";
  return CODE_TO_NAME.get(trimmed.toLowerCase()) || trimmed;
}

/** Keep the standard dropdown list, preserving any existing custom country string from a saved address. */
export function getCountryOptions(current?: string | null): string[] {
  const normalized = toCountryName(current);
  if (!normalized || COUNTRIES.includes(normalized)) return [...COUNTRIES];
  return [normalized, ...COUNTRIES];
}
