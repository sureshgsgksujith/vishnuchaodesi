/**
 * Best guess of the customer's country, used for form defaults (phone code, listing country).
 * Order: the location the customer picked in the header, the country detected from the IP
 * (cached by the postal-code lookup), the device time zone, the browser language region.
 * Falls back to the United States, which was the previous fixed default.
 * On a regional build (in. / us.chaodesi.com) it is always the region's country.
 */
import { region } from "../../app/config/region";

const selectedLocationKey = "chaodesi.home.selectedLocation";
const detectedCountryKey = "postal_lookup:current_country";

const countryAliases: Record<string, string> = {
  in: "India",
  ind: "India",
  india: "India",
  us: "United States",
  usa: "United States",
  "united states": "United States",
  "united states of america": "United States",
  gb: "United Kingdom",
  uk: "United Kingdom",
  "united kingdom": "United Kingdom",
  au: "Australia",
  australia: "Australia",
  ae: "United Arab Emirates",
  uae: "United Arab Emirates",
  "united arab emirates": "United Arab Emirates",
  sg: "Singapore",
  singapore: "Singapore",
  my: "Malaysia",
  malaysia: "Malaysia",
  qa: "Qatar",
  qatar: "Qatar",
  sa: "Saudi Arabia",
  "saudi arabia": "Saudi Arabia",
  de: "Germany",
  germany: "Germany",
  ca: "Canada",
  canada: "Canada",
};

const phoneCodeByCountry: Record<string, string> = {
  India: "+91",
  "United States": "+1",
  Canada: "+1",
  "United Kingdom": "+44",
  Australia: "+61",
  "United Arab Emirates": "+971",
  Singapore: "+65",
  Malaysia: "+60",
  Qatar: "+974",
  "Saudi Arabia": "+966",
  Germany: "+49",
};

export function normalizeCountryName(value?: string | null) {
  const key = String(value || "").trim().toLowerCase();
  return key ? countryAliases[key] || String(value).trim() : "";
}

function readStoredCountry() {
  try {
    const selected = JSON.parse(localStorage.getItem(selectedLocationKey) || "null") as { countryName?: string } | null;
    const selectedCountry = normalizeCountryName(selected?.countryName);
    if (selectedCountry) return selectedCountry;
  } catch {
    // ignore a malformed stored location
  }
  try {
    return normalizeCountryName(localStorage.getItem(detectedCountryKey));
  } catch {
    return "";
  }
}

function countryFromTimeZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") return "India";
    if (zone === "Asia/Dubai") return "United Arab Emirates";
    if (zone === "Asia/Singapore") return "Singapore";
    if (zone === "Europe/London") return "United Kingdom";
    if (zone.startsWith("Australia/")) return "Australia";
    if (zone.startsWith("America/") || zone.startsWith("US/")) return "United States";
  } catch {
    // Intl unavailable
  }
  return "";
}

function countryFromLanguage() {
  const locale = navigator.languages?.find((language) => language.includes("-")) || navigator.language || "";
  const region = locale.split("-").pop() || "";
  return region.length === 2 ? normalizeCountryName(region) : "";
}

export function getDefaultCountryName() {
  if (region.isRestricted) return region.countryName;
  return readStoredCountry() || countryFromTimeZone() || countryFromLanguage() || "United States";
}

/** The default country's calling code; "+1" when unknown or not among `allowedCodes`. */
export function getDefaultPhoneCountryCode(allowedCodes?: readonly string[]) {
  const code = phoneCodeByCountry[getDefaultCountryName()] || "+1";
  return !allowedCodes || allowedCodes.includes(code) ? code : "+1";
}

/** Names a country list may use for the default country (e.g. "United States of America"). */
export function getCountryNameVariants(countryName: string) {
  const normalized = normalizeCountryName(countryName);
  return [
    normalized,
    ...Object.entries(countryAliases)
      .filter(([, name]) => name === normalized)
      .map(([alias]) => alias),
  ].map((name) => name.toLowerCase());
}
