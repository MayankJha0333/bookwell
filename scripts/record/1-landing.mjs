import {
  BASE,
  finish,
  makeContext,
  moveTo,
  scrollToSelector,
  shot,
  sleep,
  smoothScroll,
  startServer,
} from "./_shared.mjs";

const server = await startServer();
const ctx = await makeContext();
const page = ctx.pages()[0] ?? (await ctx.newPage());

await page.goto(BASE, { waitUntil: "domcontentloaded" });
await sleep(4200); // hero timeline + live openings card
await moveTo(page, 690, 640, 700); // drift toward the CTA
await sleep(700);
await shot(page, "01-hero");

await scrollToSelector(page, "#services", -60, 1100);
await sleep(2300); // cards stagger in
await shot(page, "02-services");

await scrollToSelector(page, "#experience", -40, 1100);
await sleep(2200); // steps + stats count up

await page.evaluate(() => window.scrollBy({ top: 620, behavior: "smooth" }));
await sleep(1600);

await scrollToSelector(page, "#team", -60, 1000);
await sleep(2000);

await smoothScroll(page, await page.evaluate(() => document.body.scrollHeight), 1300);
await sleep(1900); // CTA band

await finish(ctx, page, "seg1.webm");
server.kill();
process.exit(0);
