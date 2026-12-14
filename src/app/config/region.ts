/**
 * The country this build serves, set per deployment by the Vite mode:
 *   npm run build:in  -> in.chaodesi.com  (India; default Hyderabad, Telangana)
 *   npm run build:us  -> us.chaodesi.com  (United States; default Novi, Michigan)
 *   npm run build     -> dev.chaodesi.com (test site; every country, no fallback)
 *
 * On a regional build the detected location is used only when it is inside the region;
 * a visitor anywhere else (or whose location is unknown) gets the region's default city.
 */
export type RegionLocation = {
  countryName: string;
  stateName: string;
  cityName: string;
};

const readEnv = (value: string | undefined) => value?.trim() || "";

const countryCode = readEnv(import.meta.env.VITE_REGION_COUNTRY_CODE).toUpperCase();
const countryName = readEnv(import.meta.env.VITE_REGION_COUNTRY_NAME);

export const region = {
  code: readEnv(import.meta.env.VITE_REGION_CODE).toUpperCase() || "GLOBAL",
  countryCode,
  countryName,
  defaultStateName: readEnv(import.meta.env.VITE_REGION_DEFAULT_STATE),
  defaultCityName: readEnv(import.meta.env.VITE_REGION_DEFAULT_CITY),
  /** True on in.chaodesi.com / us.chaodesi.com; false on the test site. */
  isRestricted: Boolean(countryName),
};

const normalize = (value?: string | null) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// Every spelling of the region's country a geocoder, IP service or the database may use.
const regionCountryKeys = new Set(
  [
    countryCode,
    countryName,
    ...readEnv(import.meta.env.VITE_REGION_COUNTRY_ALIASES).split(","),
  ]
    .map(normalize)
    .filter(Boolean),
);

/** True on the test site, or when `country` (name or code) is this region's country. */
export function isCountryInRegion(country?: string | null) {
  return !region.isRestricted || regionCountryKeys.has(normalize(country));
}

/** The region's default location (e.g. Hyderabad, Telangana, India); null on the test site. */
export function getRegionDefaultLocation(): RegionLocation | null {
  if (!region.isRestricted) {
    return null;
  }

  return {
    countryName: region.countryName,
    stateName: region.defaultStateName,
    cityName: region.defaultCityName,
  };
}

/** The region's country name, or `fallback` on the test site (keeps its old defaults). */
export function regionCountryOr(fallback: string) {
  return region.countryName || fallback;
}
