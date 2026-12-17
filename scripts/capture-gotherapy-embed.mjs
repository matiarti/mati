import { chromium } from "playwright";

const shots = [
  {
    url: "https://gotherapy.lt/specialistams",
    path: "assets/gotherapy/embed-therapists.png",
    scrollPath: "assets/gotherapy/embed-therapists-scroll.png",
  },
  {
    url: "https://gotherapy.lt/",
    path: "assets/gotherapy/embed-home.png",
    scrollPath: "assets/gotherapy/embed-home-scroll.png",
  },
  {
    url: "https://gotherapy.lt/paslaugos/individuali-psichologo-konsultacija",
    path: "assets/gotherapy/embed-clients.png",
    scrollPath: "assets/gotherapy/embed-clients-scroll.png",
  },
  {
    url: "https://gotherapy.lt/verslams#how-it-works",
    path: "assets/gotherapy/embed-organizations.png",
    scrollPath: "assets/gotherapy/embed-organizations-scroll.png",
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

for (const shot of shots) {
  await page.goto(shot.url, { waitUntil: "networkidle" });
  const accept = page.getByRole("button", { name: /Priimti viską/i });
  if (await accept.isVisible().catch(() => false)) {
    await accept.click();
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: shot.path, type: "png" });
  await page.screenshot({ path: shot.scrollPath, type: "png", fullPage: true });
}

await browser.close();