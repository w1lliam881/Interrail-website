/**
 * Records a ~75 s product walkthrough of the REAL app (no mock-ups).
 *   1. Start the app:   npm run build && npm start   (or npm run dev)
 *   2. Record:          npm run demo:record          (DEMO_URL defaults to http://localhost:3000)
 * Output: demo/on-the-rail-demo.mp4 (needs ffmpeg; otherwise the raw .webm is kept).
 * Requires Playwright with Chromium installed (`npx playwright install chromium` if missing).
 */
const { chromium } = require("playwright");
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BASE = process.env.DEMO_URL || "http://localhost:3000";
const OUT = path.join(__dirname, "..", "demo");
const SIZE = { width: 1440, height: 900 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function glide(page, distance, ms = 2500) {
  const steps = Math.max(1, Math.round(ms / 16));
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, distance / steps);
    await wait(16);
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
  const browser = await chromium.launch(proxy ? { proxy } : {});
  const ctx = await browser.newContext({ viewport: SIZE, recordVideo: { dir: OUT, size: SIZE }, locale: "sv-SE" });
  const page = await ctx.newPage();
  await page.mouse.move(720, 450);

  // 1 · Inspiration
  await page.goto(BASE + "/", { waitUntil: "load" });
  await wait(3500);
  await page.getByRole("button", { name: "Visa bild 2" }).click();
  await wait(3500);
  await glide(page, 900, 2500);
  await wait(800);
  await page.locator("#route").scrollIntoViewIfNeeded();
  for (let i = 0; i < 2; i++) { await glide(page, 650, 1600); await wait(1000); }

  // 2 · Discover
  await page.goto(BASE + "/app/discover", { waitUntil: "load" });
  await wait(2500);
  await glide(page, 1300, 2500);
  await wait(800);
  await page.goto(BASE + "/app/discover/prague", { waitUntil: "load" });
  await wait(2500);

  // 3 · Create a trip
  await page.goto(BASE + "/app/trips/new", { waitUntil: "load" });
  await wait(1000);
  await page.getByLabel("Namn på resan").pressSequentially("Sommar genom Centraleuropa", { delay: 30 });
  await page.getByRole("button", { name: "Kultur" }).click();
  await page.getByRole("button", { name: "Mat" }).click();
  await wait(600);
  await page.getByRole("button", { name: "Fortsätt →" }).click();
  await wait(1200);
  for (const city of ["Venedig", "Köpenhamn", "Wien", "Berlin", "Prag"]) {
    await page.getByRole("button", { name: new RegExp("Lägg till " + city) }).click();
    await wait(450);
  }
  await wait(800);
  await page.getByRole("button", { name: "Skapa resan" }).click();
  await page.waitForURL(/\/app\/trips\/[0-9a-f-]{20,}/);
  await wait(4500);

  // 4 · The journey: map, rail network, smarter order
  await page.getByRole("button", { name: "Nattåg" }).click();
  await wait(1200);
  await page.getByRole("button", { name: "Dagtåg" }).click();
  await wait(2200);
  await page.locator(".otr-stop").nth(3).click();
  await wait(2500);
  await page.getByRole("button", { name: "Förbättra ordningen" }).click();
  await wait(3500);
  await page.keyboard.press("Escape");
  await wait(800);
  await page.getByRole("button", { name: "Lägg till mina tågdetaljer" }).first().click();
  await page.locator("input[type=time]").first().fill("07:21");
  await page.locator("input[type=time]").nth(1).fill("12:36");
  await page.getByLabel("Operatör").fill("SJ");
  await page.getByLabel("Platsbokning").selectOption("booked");
  await page.getByRole("button", { name: "Spara", exact: true }).first().click();
  await wait(1800);

  // 5 · Day by day, budget, bookings
  await page.getByRole("tab", { name: "Dag för dag" }).click();
  await wait(1200);
  await glide(page, 900, 2000);
  await wait(600);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await wait(800);
  await page.getByRole("tab", { name: "Budget" }).click();
  await page.getByRole("button", { name: "Lägg till utgift" }).click();
  await page.getByLabel("Belopp").fill("1200");
  await page.getByLabel("Beskrivning").fill("Platsbokningar");
  await page.getByRole("button", { name: "Spara" }).click();
  await wait(2000);
  await page.getByRole("tab", { name: "Bokningar" }).click();
  await page.getByRole("button", { name: "Lägg till bokning" }).click();
  await page.getByLabel("Titel").fill("Hostel i Prag");
  await page.getByLabel("Bokningsnummer").fill("HX-4821");
  await page.getByRole("button", { name: "Spara" }).click();
  await wait(2500);

  // 6 · End on the collection
  await page.goto(BASE + "/app/trips", { waitUntil: "load" });
  await wait(4000);

  const video = page.video();
  await ctx.close();
  await browser.close();
  const webm = await video.path();
  const mp4 = path.join(OUT, "on-the-rail-demo.mp4");
  try {
    execSync(`ffmpeg -y -loglevel error -i "${webm}" -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart "${mp4}"`);
    fs.unlinkSync(webm);
    console.log("Saved", mp4);
  } catch {
    console.log("ffmpeg not available – raw video at", webm);
  }
})();
