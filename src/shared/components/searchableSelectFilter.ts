export type SearchableSelectOption = { value: string; label: string };

/** Lower-cases and strips accents, so "telan" finds "Telangana" and "sao" finds "São Paulo". */
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Options whose label contains the query; labels that start with it come first. */
export function filterSearchableOptions(options: SearchableSelectOption[], query: string) {
  const needle = normalize(query);
  if (!needle) return options;
  const startsWith: SearchableSelectOption[] = [];
  const contains: SearchableSelectOption[] = [];
  for (const option of options) {
    const label = normalize(option.label);
    if (label.startsWith(needle)) startsWith.push(option);
    else if (label.includes(needle)) contains.push(option);
  }
  return [...startsWith, ...contains];
}
