import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

async function loadNormalizer() {
  const source = (await read("src/features/dashboard/api/listingCategoriesApi.ts")).replace(/^import .*$/gm, "");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  return module.normalizeListingCategoryTree;
}

const detail = (id, name) => ({ id, name, slug: name.toLowerCase() });
const sub = (id, name, details) => ({ id, name, slug: name.toLowerCase(), detailedCategories: details });

// Same shape as the live /ListingCategories/tree: a stub "Events & Tickets" (id 10)
// listed before the full one (id 16), and stub Child Care subcategory (94) before 158.
const liveShape = [
  { id: 10, name: "Events & Tickets", slug: "events-tickets", subCategories: [
    sub(103, "Concerts & Music Events", [detail(1, "Live Concerts")]),
  ] },
  { id: 12, name: "Care Services", slug: "care-services", subCategories: [
    sub(94, "Child Care Services", [detail(2, "Day Care Centers")]),
    sub(158, "Child Care Services", [detail(3, "Day Care Centers"), detail(4, "After School Care"), detail(5, "Infant Care")]),
    sub(80, "Home Health Care", [detail(6, "Home Care Aides")]),
  ] },
  { id: 16, name: "Events & Tickets", slug: "tickets-events", subCategories: [
    sub(159, "Concerts & Music Events", [detail(7, "Live Concerts"), detail(8, "DJ Nights")]),
    sub(108, "Sports Events", [detail(9, "Cricket Matches")]),
  ] },
];

test("same-named categories and subcategories merge into the fuller node", async () => {
  const normalize = await loadNormalizer();
  const tree = normalize(liveShape);

  assert.deepEqual(tree.map((c) => c.name), ["Events & Tickets", "Care Services"]);

  const events = tree.find((c) => c.name === "Events & Tickets");
  assert.equal(events.id, 16, "posts must use the full category's id");
  assert.deepEqual(events.subCategories.map((s) => s.id), [159, 108]);

  const care = tree.find((c) => c.name === "Care Services");
  assert.deepEqual(care.subCategories.map((s) => s.name), ["Child Care Services", "Home Health Care"]);
  const childCare = care.subCategories.find((s) => s.name === "Child Care Services");
  assert.equal(childCare.id, 158);
  assert.deepEqual(childCare.detailedCategories.map((d) => d.name), ["Day Care Centers", "After School Care", "Infant Care"]);
});

test("children that only a duplicate has are kept, not dropped", async () => {
  const normalize = await loadNormalizer();
  const tree = normalize([
    { id: 1, name: "A", slug: "a", subCategories: [sub(11, "S", [detail(1, "Only In Stub")])] },
    { id: 2, name: "a ", slug: "a2", subCategories: [sub(21, "S", [detail(2, "X"), detail(3, "Y")]), sub(22, "T", [])] },
  ]);

  assert.equal(tree.length, 1);
  assert.equal(tree[0].id, 2);
  assert.deepEqual(tree[0].subCategories[0].detailedCategories.map((d) => d.name), ["X", "Y", "Only In Stub"]);
});

test("every posting screen loads the tree through the normalizing API helper", async () => {
  const api = await read("src/features/dashboard/api/listingCategoriesApi.ts");
  assert.match(api, /return normalizeListingCategoryTree\(/);
  const fallback = await read("src/features/dashboard/config/listingCategoryTree.ts");
  assert.match(fallback, /fallbackListingCategoryTree: ListingCategoryOption\[\] = normalizeListingCategoryTree\(/);
});
