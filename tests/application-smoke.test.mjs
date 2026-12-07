import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

test("customer router retains core marketplace flows", async () => {
  const source = await readFile(new URL("../src/app/router/AppRouter.tsx", import.meta.url), "utf8");
  for (const route of ["login", "listing", "service", "payment"]) assert.match(source.toLowerCase(), new RegExp(route));
});

test("legacy registration email profile links redirect to the customer profile", async () => {
  const source = await readFile(new URL("../src/app/router/AppRouter.tsx", import.meta.url), "utf8");
  assert.match(
    source,
    /path="\/user-info"[\s\S]*?<Navigate to="\/dashboard\/my-profile" replace \/>/,
  );
});

test("legacy validation script is valid JavaScript", async () => {
  const source = await readFile(new URL("../src/js/custom_validation.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /<!--|-->/);
  new Function(source);
});

test("shared posting validation rejects values longer than database limits", async () => {
  const source = await readFile(new URL("../src/features/dashboard/utils/postingFieldValidation.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const validation = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const bootSpace = { key: "boot_space", label: "Boot Space", type: "text" };

  assert.equal(validation.getPostingFieldMaxLength(bootSpace), 50);
  assert.equal(validation.getPostingFieldValidationError(bootSpace, "x".repeat(50)), "");
  assert.equal(
    validation.getPostingFieldValidationError(bootSpace, "x".repeat(51)),
    "Boot Space must be 50 characters or fewer.",
  );
});

test("posting numeric fields reject negative values while coordinates remain signed", async () => {
  const source = await readFile(new URL("../src/features/dashboard/utils/postingFieldValidation.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const validation = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const price = { key: "price", label: "Price", type: "number" };
  const latitude = { key: "latitude", label: "Google Map Latitude", type: "number" };

  assert.equal(validation.getPostingFieldValidationError(price, "-1"), "Price cannot be negative.");
  assert.equal(validation.getPostingFieldValidationError(price, "0"), "");
  assert.equal(validation.getPostingNumberMinimum(price), "0");
  assert.equal(validation.getPostingFieldValidationError(latitude, "-33.8688"), "");
  assert.equal(validation.getPostingNumberMinimum(latitude), undefined);
});

test("all posting variants display and enforce non-negative validation", async () => {
  const [listing, classified, servicePartner, serviceOnboarding] = await Promise.all([
    readFile(new URL("../src/features/dashboard/ui/ListingFormPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/dashboard/ui/ClassifiedPostingPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/dashboard/ui/ServicePartnerPostingPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/dashboard/ui/ServiceOnboardingPage.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(listing, /Negative values are not allowed\./);
  assert.match(listing, /Price cannot be negative\./);
  assert.match(classified, /getPostingNumberMinimum/);
  assert.match(servicePartner, /Service package prices cannot be negative\./);
  assert.match(servicePartner, /Year established cannot be negative\./);
  assert.match(serviceOnboarding, /Business experience cannot be negative\./);
});

test("real-estate property type remains selectable and changes its dependent fields", async () => {
  const listing = await readFile(new URL("../src/features/dashboard/ui/ListingFormPage.tsx", import.meta.url), "utf8");
  assert.match(listing, /const propertyTypeGroup = attribute\("property_type_group"\) \|\| inferredPropertyTypeGroup/);
  assert.match(listing, /options=\{\["Residential", "Commercial"\]\}/);
  assert.match(listing, /fieldKey="property_type_group"/);
  assert.match(listing, /if \(!inferredPropertyTypeGroup \|\| attribute\("property_type_group"\)\)/);
  assert.match(listing, /const isCommercial = propertyTypeGroup === "Commercial"/);
  assert.match(listing, /const isResidential = propertyTypeGroup === "Residential"/);
  assert.match(listing, /onChange=\{updatePropertyTypeGroup\}/);
  assert.match(listing, /getListingKind\(form\.categoryName, form\.subCategory, form\.detailCategory, getAttributeValue\(categoryAttributes, "property_type_group"\)\)/);
});

test("live Yellow Pages taxonomy is authoritative over the offline fallback", async () => {
  const [formPage, fallbackTree] = await Promise.all([
    readFile(new URL("../src/features/dashboard/ui/ListingFormPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/dashboard/config/listingCategoryTree.ts", import.meta.url), "utf8"),
  ]);

  assert.match(formPage, /return apiCategory \|\| fallbackCategory/);
  assert.doesNotMatch(formPage, /getFallbackDetailedCategoryOptions/);
  assert.doesNotMatch(fallbackTree, /id: 13027, name: "Weekly Rentals"/);
});

test("closing a guest login prompt returns to the exact previous results page", async () => {
  const detailPages = await Promise.all([
    readFile(new URL("../src/features/listing/ui/ListingDetailPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/listing/ui/EventDetailPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/classifieds/ui/ClassifiedPages.tsx", import.meta.url), "utf8"),
  ]);

  for (const source of detailPages) {
    assert.match(source, /isLoginPromptOpen/);
    assert.match(source, /onClose=\{closeLoginPrompt\}/);
    assert.match(source, /if \(!isAuthenticated\) \{\s*setListing\(null\)/);
    assert.match(source, /navigate\(-1\)/);
    assert.doesNotMatch(source, /role="status"/);
    assert.doesNotMatch(source, /closeTo="\/(?:all-listing|classifieds\/ads-all)/);
  }
});

test("public listing cards use a real placeholder for missing and broken images", async () => {
  const [images, listings] = await Promise.all([
    readFile(new URL("../src/features/dashboard/utils/listingImages.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/features/listing/ui/AllListingPage.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(images, /listings\/placeholder\.png/);
  assert.match(images, /event\.currentTarget\.src = fallbackListingImageUrl/);
  assert.match(listings, /onError=\{setFallbackListingImage\}/);
  assert.doesNotMatch(listings, /public-listing-image-empty/);
});

test("account registration mobile number accepts digits only", async () => {
  const [sanitizerSource, loginPage] = await Promise.all([
    readFile(new URL("../src/features/auth/utils/mobileNumber.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/features/auth/ui/LoginPage.tsx", import.meta.url), "utf8"),
  ]);
  const compiled = ts.transpileModule(sanitizerSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const { sanitizeMobileNumber } = await import(
    `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
  );

  assert.equal(sanitizeMobileNumber("abc123-45 xyz"), "12345");
  assert.match(loginPage, /inputMode="numeric"/);
  assert.match(loginPage, /pattern="\[0-9\]\*"/);
  assert.match(loginPage, /setMobileNumber\(sanitizeMobileNumber\(e\.target\.value\)\)/);
});

test("get quote flow does not wait for geolocation before loading providers", async () => {
  const [servicesPage, detailedPage] = await Promise.all([
    readFile(new URL("../src/features/allServices/ui/AllServicesPage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/features/allServices/ui/AllServicesDetailedPage.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(servicesPage, /sessionStorage\.setItem\("chaodesi\.allServices\.directory"/);
  assert.doesNotMatch(
    detailedPage,
    /currentLocation\.status === "loading" \|\| currentLocation\.status === "idle"/,
  );
  assert.match(detailedPage, /getPublicAllServicePostings\(\{/);
});
