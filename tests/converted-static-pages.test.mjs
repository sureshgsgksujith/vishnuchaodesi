import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

// These menu destinations used to render the static HTML template; they must stay live React pages.
const convertedPaths = [
  "/jobs/index",
  "/jobs/all-jobs",
  "/events",
  "/products",
  "/service-experts/index",
  "/service-experts/all-experts",
  "/places/index",
  "/faq",
  "/how-to",
  "/feedback",
];

test("converted static pages are routed to React pages and excluded from the static template routes", async () => {
  const router = await read("src/app/router/AppRouter.tsx");
  for (const path of convertedPaths) {
    assert.match(router, new RegExp(`path: "${path.replace(/[/.]/g, "\\$&")}",\\s+element:`), `${path} should be in convertedStaticRoutes`);
  }
  assert.match(router, /const excludedStaticRoutes = \[\s*\.\.\.convertedStaticRoutes\.map\(\(route\) => route\.path\)/);
  assert.match(router, /\{convertedStaticRoutes\.map\(\(route\) => \(\s*<Route key=\{route\.path\} path=\{route\.path\} element=\{route\.element\} \/>/);
});

test("artist tour pages are routed", async () => {
  const router = await read("src/app/router/AppRouter.tsx");
  assert.match(router, /path="\/dashboard\/artist-tours\/new"/);
  assert.match(router, /path="\/artist-tours\/:tourId"/);
});

test("support pages define the FAQ, how-to and feedback content", async () => {
  const support = await read("src/features/support/ui/SupportPage.tsx");
  for (const kind of ["faq", "\"how-to\"", "feedback"]) {
    assert.match(support, new RegExp(`\\n  ${kind}: \\{`), `${kind} content missing`);
  }
});

test("menus link to live pages, not raw template files or missing routes", async () => {
  const bottomNav = await read("src/shared/components/MobileBottomNav.tsx");
  assert.doesNotMatch(bottomNav, /href: "\/template-17\//);
  const explore = await read("src/features/home/ui/exploreMenuData.ts");
  assert.doesNotMatch(explore, /"\/news\/index"/);
});
