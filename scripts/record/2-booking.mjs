import {
  BASE,
  finish,
  humanClick,
  makeContext,
  scrollToSelector,
  shot,
  sleep,
  startServer,
  typeInto,
} from "./_shared.mjs";

const server = await startServer();
const ctx = await makeContext();
const page = ctx.pages()[0] ?? (await ctx.newPage());

await page.goto(`${BASE}/book`, { waitUntil: "domcontentloaded" });
await sleep(1900);

/* step 1 — service */
await humanClick(page, page.getByRole("button", { name: /Radiance Facial/ }));
await sleep(500);
await humanClick(page, page.getByRole("button", { name: "Continue" }));
await sleep(900);

/* step 2 — specialist */
await humanClick(page, page.getByRole("button", { name: /First available/ }));
await sleep(600);
await humanClick(page, page.getByRole("button", { name: "Continue" }));
await sleep(1100);

/* step 3 — real availability */
const dates = page.locator("button:not([disabled])", {
  has: page.locator("span.font-display"),
});
await humanClick(page, dates.nth(1)); // second open day
await sleep(900);
await shot(page, "03-wizard-slots");
await humanClick(
  page,
  page.getByRole("button", { name: /^\d{1,2}:\d{2} (AM|PM)$/ }).nth(2)
);
await sleep(700);
await humanClick(page, page.getByRole("button", { name: "Continue" }));
await sleep(800);

/* step 4 — details */
await typeInto(page, page.getByPlaceholder("Jane Appleseed"), "Sophia Turner");
await typeInto(page, page.getByPlaceholder("+1 (555) 000-0000"), "+1 (555) 234-8890");
await typeInto(page, page.getByPlaceholder("jane@example.com"), "sophia.turner@example.com");
await humanClick(page, page.getByRole("button", { name: "Continue" }));
await sleep(1300);

/* step 5 — confirm */
await humanClick(page, page.getByRole("button", { name: "Confirm booking" }));
await page.waitForURL(/confirmation/, { timeout: 12000 });
await sleep(3300); // seal + reveal animation
await shot(page, "04-confirmation");
await scrollToSelector(page, ".pop-item:last-of-type", -120, 1000);
await sleep(2400); // email preview
await shot(page, "05-email-preview");

await finish(ctx, page, "seg2.webm");
server.kill();
process.exit(0);
