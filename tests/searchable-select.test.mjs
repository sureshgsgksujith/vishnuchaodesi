import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("state/city search matches anywhere, prefers prefixes and ignores case and accents", async () => {
  const compiled = ts.transpileModule(await read("src/shared/components/searchableSelectFilter.ts"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const { filterSearchableOptions } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const options = ["Andhra Pradesh", "Telangana", "Arunachal Pradesh", "São Paulo", "Madhya Pradesh"].map((label) => ({ value: label, label }));
  const labels = (query) => filterSearchableOptions(options, query).map((option) => option.label);

  assert.equal(labels("").length, options.length);
  assert.deepEqual(labels("TELAN"), ["Telangana"]);
  assert.deepEqual(labels("pradesh"), ["Andhra Pradesh", "Arunachal Pradesh", "Madhya Pradesh"]);
  assert.deepEqual(labels("a"), ["Andhra Pradesh", "Arunachal Pradesh", "Telangana", "São Paulo", "Madhya Pradesh"]);
  assert.deepEqual(labels("sao"), ["São Paulo"]);
  assert.deepEqual(labels("zzz"), []);
});

test("every location dialog uses the searchable dropdown for state and city", async () => {
  for (const path of [
    "src/features/home/ui/HomeHeroSection.tsx",
    "src/features/localServices/ui/LocalServicesPage.tsx",
    "src/features/community/ui/CommunityHomePage.tsx",
    "src/features/home/ui/UserHomeHeader.tsx",
  ]) {
    const source = await read(path);
    assert.match(source, /searchPlaceholder="Search state"/, path);
    assert.match(source, /searchPlaceholder="Search city"/, path);
  }
});
