import {
  BASE,
  finish,
  humanClick,
  makeContext,
  moveTo,
  shot,
  sleep,
  startServer,
} from "./_shared.mjs";

const server = await startServer();
const ctx = await makeContext();
const page = ctx.pages()[0] ?? (await ctx.newPage());

/* dashboard */
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await sleep(3400); // KPI count-ups, charts grow
await shot(page, "06-dashboard");

/* calendar */
await page.goto(`${BASE}/admin/calendar`, { waitUntil: "domcontentloaded" });
await sleep(2200);

/* focus one specialist so drops on occupied slots always conflict */
await humanClick(page, page.getByRole("button", { name: "Amara" }));
await sleep(1100);

async function visibleGrabbables() {
  const handles = await page.$$("button[data-block].cursor-grab");
  const out = [];
  for (const h of handles) {
    const bb = await h.boundingBox();
    if (bb && bb.y > 190 && bb.y + bb.height < 1035 && bb.height >= 22) {
      out.push({ h, bb });
    }
  }
  return out.sort((a, b) => a.bb.y - b.bb.y);
}

let blocks = await visibleGrabbables();
if (blocks.length < 2) {
  await page.mouse.move(960, 600);
  await page.mouse.wheel(0, -300);
  await sleep(700);
  blocks = await visibleGrabbables();
}
const [src, tgt] = [blocks[0], blocks.find((b) => Math.abs(b.bb.y - blocks[0].bb.y) > 50) ?? blocks[1]];

const center = (bb) => [bb.x + bb.width / 2, bb.y + bb.height / 2];

/* 1) drop onto an occupied slot → engine rejects it */
{
  const [sx, sy] = center(src.bb);
  const [tx, ty] = center(tgt.bb);
  await moveTo(page, sx, sy, 600);
  await sleep(350);
  await page.mouse.down();
  await sleep(300);
  await page.mouse.move(tx, ty, { steps: 34 });
  await sleep(650);
  await page.mouse.up();
  await page.getByText(/Conflict — that time/).waitFor({ timeout: 5000 });
  await sleep(2100); // read the rejection toast
}

/* 2) drop into a free evening gap → reschedule succeeds */
{
  const fresh = await visibleGrabbables();
  const pick = fresh[fresh.length - 1] ?? fresh[0];
  const col = await pick.h.evaluate((el) => {
    const r = el.closest("[data-col]").getBoundingClientRect();
    return { x: r.x, width: r.width, bottom: r.bottom, top: r.top };
  });
  const [sx, sy] = center(pick.bb);
  const dropY = Math.min(col.bottom - 70, 1010);
  await moveTo(page, sx, sy, 500);
  await sleep(300);
  await page.mouse.down();
  await sleep(300);
  await page.mouse.move(col.x + col.width / 2, dropY, { steps: 32 });
  await sleep(650);
  await page.mouse.up();
  await page.getByText(/moved to/).waitFor({ timeout: 5000 });
  await sleep(2000);
}

await shot(page, "07-calendar");
await sleep(900);

await finish(ctx, page, "seg3.webm");
server.kill();
process.exit(0);
