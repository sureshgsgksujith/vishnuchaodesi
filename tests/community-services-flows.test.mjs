import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("invited customers can see and answer group invitations", async () => {
  const api = await read("features/community/api/communityApi.ts");
  assert.match(api, /\/community\/groups\/invitations\/mine/);
  assert.match(api, /\/community\/groups\/invitations\/\$\{invitationId\}\/\$\{decision\}/);
  const portal = await read("features/community/ui/CommunityPortalPage.tsx");
  assert.match(portal, /key: "invites" as const/);
  assert.match(portal, /respondGroupInvitation\(invitation\.id, decision\)/);
  // The invitation notification links here.
  assert.match(portal, /viewParams\.get\("view"\) === "invites"/);
});

test("My Groups always includes the customer's own groups", async () => {
  const api = await read("features/community/api/communityApi.ts");
  assert.match(api, /membership: "MINE"/);
  const portal = await read("features/community/ui/CommunityPortalPage.tsx");
  assert.match(portal, /section === "groups"\) \{\s*setGroups\(await loadMyAndDiscoverableGroups\(\)\)/);
});

test("group chat stays visible when admins-only mode is switched on", async () => {
  const page = await read("features/community/ui/GroupDetailPage.tsx");
  assert.match(page, /conversation\.conversationType === "ANNOUNCEMENT"/);
  assert.doesNotMatch(page, /conversation\.conversationType === "GROUP",\s*\);/);
  assert.match(page, /conversation\.canSendMessages === false/);
});

test("group page restores a pending join request and lets members post", async () => {
  const page = await read("features/community/ui/GroupDetailPage.tsx");
  assert.match(page, /value\.currentUserRequestStatus === "PENDING"\s*\?\s*"pending"/);
  assert.match(page, /<CreatePost groups=\{\[group\]\} done=\{reload\} \/>/);
  assert.match(page, /<PostCards posts=\{posts\}/);
});

test("Messages opens the conversation named in the link", async () => {
  const portal = await read("features/community/ui/CommunityPortalPage.tsx");
  assert.match(portal, /searchParams\.get\("conversation"\)/);
  const friend = await read("features/community/ui/FriendProfilePage.tsx");
  assert.match(friend, /\/community\/messages\?conversation=\$\{profile\.conversationId\}/);
});

test("booking support requests are linked to the booking and listed", async () => {
  const panel = await read("features/servicesMarketplace/ui/BookingAftercarePanel.tsx");
  assert.match(panel, /bookingPublicId: bookingId/);
  assert.match(panel, /getServicesSupportTickets\(\)/);
});

test("API errors surface the server message or a known code", async () => {
  const source = await read("shared/api/apiError.ts");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText.replace(/^import axios from "axios";/m, "const axios = { isAxiosError: (e) => Boolean(e && e.isAxiosError) };");
  const { apiErrorMessage } = await import(`data:text/javascript,${encodeURIComponent(js)}`);
  const axiosError = (status, data) => ({ isAxiosError: true, response: { status, data } });
  assert.equal(apiErrorMessage(axiosError(409, { message: "Transfer ownership before leaving." }), "x"), "Transfer ownership before leaving.");
  assert.match(apiErrorMessage(axiosError(409, { code: "WARRANTY_NOT_ELIGIBLE" }), "x"), /not eligible for warranty/);
  assert.equal(apiErrorMessage(axiosError(403, ""), "x"), "You do not have permission to do this.");
  assert.equal(apiErrorMessage(axiosError(500, {}), "fallback"), "fallback");
  assert.equal(apiErrorMessage(new Error("plain"), "fallback"), "plain");
});

test("choosing a different time releases the old slot hold", async () => {
  const page = await read("features/servicesMarketplace/ui/ServicesMarketplacePlaceholderPage.tsx");
  assert.match(page, /function chooseSlot\(slot: ServiceSlot\)[\s\S]*?slotHold\.startAtUtc !== slot\.startAtUtc[\s\S]*?setSlotHold\(null\)/);
  assert.doesNotMatch(page, /onClick=\{\(\) => setSelectedSlot\(slot\)\}/);
  assert.match(page, /Service need: \$\{selectedRequirement\}/);
});

test("payment button never stays stuck after a failed start", async () => {
  const panel = await read("features/servicesMarketplace/ui/ServicesPaymentPanel.tsx");
  assert.match(panel, /if \(!checkoutOpened\) setBusy\(false\)/);
  assert.doesNotMatch(panel, /if \(!window\.Razorpay\) setBusy\(false\)/);
});

test("customers can block, unblock and report another customer", async () => {
  const page = await read("features/community/ui/FriendProfilePage.tsx");
  assert.match(page, /communityApi\.blockUser\(profile\.id/);
  assert.match(page, /communityApi\.unblockUser\(profile\.id\)/);
  assert.match(page, /targetType: "USER"/);
});

test("a ?conversation= deep link opens the chat once instead of looping", async () => {
  const portal = await read("features/community/ui/CommunityPortalPage.tsx");
  assert.match(portal, /handledConversationRef\.current === requestedConversation\) return;/);
  assert.match(portal, /handledConversationRef\.current = requestedConversation;/);
});

test("rate-limited reads are retried and explained to the customer", async () => {
  const client = await read("shared/api/client.ts");
  assert.match(client, /429/);
  assert.match(client, /Retry-After|retry-after/);
  const errors = await read("shared/api/apiError.ts");
  assert.match(errors, /status === 429/);
});
