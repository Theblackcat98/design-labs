// capture.mjs — headless screenshot capture for the Wave Tank lab.
// Serves the design-labs root on an ephemeral port, renders the Wave Tank in
// headless Chromium, and writes PNGs to its screenshots folder.
// Usage: node interactive-worlds/wave-tank/capture.mjs
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pw from "/home/nick/.bun/install/cache/playwright-core/1.64.1@@@1/index.mjs";

const PROJECT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(PROJECT, "../..");
const OUT = path.join(PROJECT, "screenshots");
const CHROME = path.join(process.env.HOME, ".cache/ms-playwright/chromium-1169/chrome-linux/chrome");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json",
};

// ---------- static server on an ephemeral port ----------
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.resolve(ROOT, "." + pathname);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const { size } = await stat(file);
    res.writeHead(200, {
      "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      "content-length": size,
      "cache-control": "no-store",
    });
    createReadStream(file).on("error", () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
console.log(`static server on http://127.0.0.1:${port}`);

// ---------- capture plan ----------
const SHOTS = [
  { file: "01-double-slit-caustic.png", preset: "double-slit", mode: "caustic", waitMs: 3200 },
  { file: "02-whispering-gallery-schlieren.png", preset: "whispering-gallery", mode: "schlieren", waitMs: 3200 },
  { file: "03-parabolic-mirror-ink.png", preset: "parabolic-mirror", mode: "ink", waitMs: 3200 },
];

const errors = [];
let browser;
try {
  browser = await pw.chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--force-color-profile=srgb"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}\n${e.stack || ""}`));
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`); });

  await page.goto(`http://127.0.0.1:${port}/interactive-worlds/wave-tank/`, { waitUntil: "load", timeout: 15000 });
  await page.waitForSelector("#tank");

  for (const shot of SHOTS) {
    // Drive the UI exactly like a user: preset button + render-mode segment.
    await page.click(`#presets button[data-preset="${shot.preset}"]`);
    await page.click(`#render-modes button[data-mode="${shot.mode}"]`);
    await page.waitForTimeout(shot.waitMs); // let wavefronts propagate & fringes form
    const out = path.join(OUT, shot.file);
    await page.screenshot({ path: out });
    console.log(`captured ${shot.file} (${shot.preset} / ${shot.mode}, ${shot.waitMs}ms)`);
  }
  await browser.close();
  browser = undefined;
} finally {
  if (browser) await browser.close().catch(() => {});
  await new Promise((r) => server.close(r));
  server.closeAllConnections?.();
  console.log("server shut down cleanly");
}

if (errors.length) {
  console.error(`\n${errors.length} browser error(s):`);
  for (const e of errors) console.error("  " + e);
  process.exitCode = 1;
} else {
  console.log("\nzero pageerror / console.error events");
}