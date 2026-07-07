/**
 * Shared helpers for the automated demo recorder.
 * Usage: node scripts/record/1-landing.mjs   (etc.)
 * Requires: npm i -D playwright && npx playwright install chromium
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const PORT = 3123;
export const BASE = `http://localhost:${PORT}`;
export const RAW_DIR = path.resolve("demo-raw");
export const SHOT_DIR = path.resolve("demo-shots");
export const PROFILE = path.resolve(".pw-profile");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- production server ---------- */

export async function startServer() {
  const child = spawn("npx", ["next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    detached: false,
  });
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return child;
    } catch {}
    await sleep(400);
  }
  throw new Error("server did not start");
}

/* ---------- browser with video + cursor + local fonts ---------- */

const CURSOR_JS = `
(() => {
  const make = () => {
    if (document.getElementById("__cur") || !document.body) return;
    const c = document.createElement("div");
    c.id = "__cur";
    Object.assign(c.style, {
      position: "fixed", left: "-40px", top: "-40px", width: "22px", height: "22px",
      border: "2.5px solid #fff", borderRadius: "50%",
      background: "rgba(32,36,31,.78)", zIndex: 2147483647,
      pointerEvents: "none", transform: "translate(-50%,-50%) scale(1)",
      boxShadow: "0 2px 10px rgba(0,0,0,.4), inset 0 0 0 1px rgba(0,0,0,.25)",
      transition: "transform .12s ease",
    });
    document.body.appendChild(c);
    window.addEventListener("pointermove", (e) => {
      c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px";
    }, true);
    window.addEventListener("pointerdown", (e) => {
      c.style.transform = "translate(-50%,-50%) scale(.62)";
      const r = document.createElement("div");
      Object.assign(r.style, {
        position: "fixed", left: e.clientX + "px", top: e.clientY + "px",
        width: "10px", height: "10px", borderRadius: "50%",
        border: "2px solid rgba(198,161,91,.9)", zIndex: 2147483646,
        pointerEvents: "none", transform: "translate(-50%,-50%)",
        transition: "all .45s ease-out", opacity: "1",
      });
      document.body.appendChild(r);
      requestAnimationFrame(() => {
        r.style.width = "46px"; r.style.height = "46px"; r.style.opacity = "0";
      });
      setTimeout(() => r.remove(), 500);
    }, true);
    window.addEventListener("pointerup", () => {
      c.style.transform = "translate(-50%,-50%) scale(1)";
    }, true);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", make);
  } else make();
})();
`;

/* serve Cormorant Garamond + Jost from /public/fonts when Google Fonts is unreachable */
function localFontCss() {
  const face = (fam, w, style, file) => `
@font-face { font-family:'${fam}'; font-style:${style}; font-weight:${w};
  font-display:swap; src:url('${BASE}/fonts/${file}') format('woff2'); }`;
  return [
    ...[400, 500, 600, 700].map((w) =>
      face("Cormorant Garamond", w, "normal", `cormorant-garamond-latin-${w}-normal.woff2`)
    ),
    ...[400, 500, 600].map((w) =>
      face("Cormorant Garamond", w, "italic", `cormorant-garamond-latin-${w}-italic.woff2`)
    ),
    ...[300, 400, 500, 600].map((w) =>
      face("Jost", w, "normal", `jost-latin-${w}-normal.woff2`)
    ),
    face("Jost", 400, "italic", "jost-latin-400-italic.woff2"),
  ].join("\n");
}

export async function makeContext() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    headless: true,
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    recordVideo: { dir: RAW_DIR, size: { width: 1920, height: 1080 } },
    args: ["--disable-dev-shm-usage", "--force-prefers-reduced-motion=false"],
  });
  await ctx.addInitScript(CURSOR_JS);
  if (fs.existsSync("public/fonts")) {
    await ctx.route("https://fonts.googleapis.com/**", (route) =>
      route.fulfill({ contentType: "text/css", body: localFontCss() })
    );
    await ctx.route("https://fonts.gstatic.com/**", (route) => route.abort());
  }
  return ctx;
}

/* ---------- human-ish interaction ---------- */

let cur = { x: 640, y: 400 };

export async function moveTo(page, x, y, ms = 420) {
  const steps = Math.max(10, Math.min(38, Math.round(ms / 16)));
  await page.mouse.move(x, y, { steps });
  cur = { x, y };
}

export async function humanClick(page, locator, { pause = 420, settle = 380 } = {}) {
  const loc = locator.first();
  await loc.scrollIntoViewIfNeeded();
  await sleep(160);
  const bb = await loc.boundingBox();
  if (!bb) throw new Error("no bounding box for locator");
  const x = bb.x + bb.width / 2;
  const y = bb.y + bb.height / 2;
  const dist = Math.hypot(x - cur.x, y - cur.y);
  await moveTo(page, x, y, Math.min(700, Math.max(260, dist * 0.9)));
  await sleep(pause * 0.4);
  await page.mouse.down();
  await sleep(70);
  await page.mouse.up();
  await sleep(settle);
}

export async function typeInto(page, locator, text) {
  await humanClick(page, locator, { pause: 260, settle: 140 });
  await page.keyboard.type(text, { delay: 24 });
  await sleep(220);
}

export async function smoothScroll(page, to, ms = 900) {
  await page.evaluate(
    ([to]) => window.scrollTo({ top: to, behavior: "smooth" }),
    [to]
  );
  await sleep(ms);
}

export async function scrollToSelector(page, sel, offset = -70, ms = 1000) {
  const y = await page.evaluate(
    ([sel, offset]) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      return el.getBoundingClientRect().top + window.scrollY + offset;
    },
    [sel, offset]
  );
  if (y != null) await smoothScroll(page, y, ms);
}

export async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}

/* ---------- finish: close & name the video ---------- */

export async function finish(ctx, page, outName) {
  const video = page.video();
  await ctx.close(); // flushes the recording
  const src = await video.path();
  const dest = path.join(RAW_DIR, outName);
  fs.renameSync(src, dest);
  console.log("saved", dest);
}
