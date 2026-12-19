import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Homepage scroll embed uses assets/forkeen/forkeen-home-mockup.jpg (design export).
// This script captures the live site only when you intentionally refresh from production.
const VIEWPORT_WIDTH = 1440;
const OUT_DIR = path.resolve("assets/forkeen");
const PNG_PATH = path.join(OUT_DIR, "forkeen-scroll.png");
const WEBP_PATH = path.join(OUT_DIR, "forkeen-scroll.webp");

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: VIEWPORT_WIDTH, height: 900 },
  deviceScaleFactor: 1,
});

await page.goto("https://forkeen.com/", { waitUntil: "networkidle", timeout: 120_000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: PNG_PATH, type: "png", fullPage: true });
await browser.close();

const py = spawnSync(
  "python3",
  [
    "-c",
    `from PIL import Image; im=Image.open(${JSON.stringify(PNG_PATH)}); im.save(${JSON.stringify(WEBP_PATH)}, "WEBP", quality=82, method=6); print(im.size[0], im.size[1])`,
  ],
  { encoding: "utf8" },
);
if (py.status !== 0) {
  console.error(py.stderr || py.stdout);
  process.exit(py.status ?? 1);
}
console.log("forkeen-scroll.webp", py.stdout.trim());

fs.unlinkSync(PNG_PATH);