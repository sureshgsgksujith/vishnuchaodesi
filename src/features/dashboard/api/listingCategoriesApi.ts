import { apiClient } from "../../../shared/api/client";

export type ListingDetailedCategoryOption = {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string | null;
};

export type ListingSubCategoryOption = {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string | null;
  detailedCategories: ListingDetailedCategoryOption[];
};

export type ListingCategoryOption = {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string | null;
  subCategories: ListingSubCategoryOption[];
};

export type ListingCategoryFieldDefinition = {
  id: number;
  listingCategoryId?: number | null;
  listingSubCategoryId?: number | null;
  listingDetailedCategoryId?: number | null;
  fieldKey: string;
  label: string;
  fieldType: "text" | "number" | "date" | "dropdown" | "checkbox" | "textarea" | "file";
  placeholder?: string | null;
  options: string[];
  sectionName: string;
  sectionOrder: number;
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
};

export async function getListingCategoryTree() {
  const response = await apiClient.get<ListingCategoryOption[]>("/ListingCategories/tree", {
    timeout: 8000,
  });

  return normalizeListingCategoryTree(Array.isArray(response.data) ? response.data : []);
}

/*
 * The live tree has nodes that share a name at the same level: "Events & Tickets"
 * exists twice (a 2-subcategory stub and the full 11-subcategory category), and
 * Care Services has two "Child Care Services" and two "Elder Care Services".
 * Every screen picks categories by name with `.find()`, which returned the stub,
 * so most of the real subcategories and detailed categories could not be chosen.
 * Merge same-named siblings into the one with the most children (its ids are the
 * ones posted), then add any children only the others have.
 */
export function normalizeListingCategoryTree(categories: ListingCategoryOption[]): ListingCategoryOption[] {
  return mergeSameNamed(categories, "subCategories").map((category) => ({
    ...category,
    subCategories: mergeSameNamed(category.subCategories || [], "detailedCategories").map((subCategory) => ({
      ...subCategory,
      detailedCategories: mergeSameNamed(subCategory.detailedCategories || [], null),
    })),
  }));
}

function mergeSameNamed<T extends { name: string }>(items: T[], childKey: keyof T | null): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = String(item?.name ?? "").trim().toLowerCase();
    if (!key) continue;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }

  const childrenOf = (item: T) => (childKey ? ((item[childKey] as unknown as { name: string }[]) || []) : []);

  return [...groups.values()].map((group) => {
    if (group.length === 1 || !childKey) return group[0];
    const primary = group.reduce((best, item) => (childrenOf(item).length > childrenOf(best).length ? item : best));
    // Primary's children first; the next level's merge folds same-named ones together.
    const children = [primary, ...group.filter((item) => item !== primary)].flatMap(childrenOf);
    return { ...primary, [childKey]: children };
  });
}

export async function getListingCategoryFields(
  categoryId?: number,
  subCategoryId?: number,
  detailedCategoryId?: number,
  fieldContext?: "YellowPages" | "Classifieds",
) {
  const response = await apiClient.get<ListingCategoryFieldDefinition[]>("/ListingCategoryFields", {
    params: {
      categoryId,
      subCategoryId,
      detailedCategoryId,
      fieldContext,
    },
    timeout: 8000,
  });

  return response.data;
}

export function getClassifiedSpecificationFields(
  categoryId?: number,
  subCategoryId?: number,
  detailedCategoryId?: number,
) {
  return getListingCategoryFields(categoryId, subCategoryId, detailedCategoryId, "Classifieds")
    .then((fields) => fields.length ? fields : getListingCategoryFields(categoryId, subCategoryId, detailedCategoryId));
}
