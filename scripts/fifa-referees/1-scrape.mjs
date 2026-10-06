// Árbitros internacionales FIFA (lista del año en curso) de las 54 federaciones africanas.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const CODES = { DZ: "ALG", AO: "ANG", BJ: "BEN", BW: "BOT", BF: "BFA", BI: "BDI", CV: "CPV", CM: "CMR", CF: "CTA", TD: "CHA", KM: "COM", CG: "CGO", CD: "COD", CI: "CIV", DJ: "DJI", EG: "EGY", GQ: "EQG", ER: "ERI", SZ: "SWZ", ET: "ETH", GA: "GAB", GM: "GAM", GH: "GHA", GN: "GUI", GW: "GNB", KE: "KEN", LS: "LES", LR: "LBR", LY: "LBY", MG: "MAD", MW: "MWI", ML: "MLI", MR: "MTN", MU: "MRI", MA: "MAR", MZ: "MOZ", NA: "NAM", NE: "NIG", NG: "NGA", RW: "RWA", ST: "STP", SN: "SEN", SC: "SEY", SL: "SLE", SO: "SOM", ZA: "RSA", SS: "SSD", SD: "SDN", TZ: "TAN", TG: "TOG", TN: "TUN", UG: "UGA", ZM: "ZAM", ZW: "ZIM" };
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
const result = {};
const log = [];
for (const [iso, code] of Object.entries(CODES)) {
  const page = await ctx.newPage();
  try {
    await page.goto(`https://inside.fifa.com/associations/${code}/referees`, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForSelector("text=International match officials", { timeout: 45000 });
    await page.waitForTimeout(2000);
    await page.evaluate(() => document.getElementById("onetrust-consent-sdk")?.remove());
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Show all")?.click());
    await page.waitForTimeout(2500);
    const data = await page.evaluate(() => {
      const yearMatch = document.body.innerText.match(/List year:\s*(\d{4})/);
      const rows = [...document.querySelectorAll("table tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.innerText.trim()));
      return { year: yearMatch ? yearMatch[1] : null, rows };
    });
    result[iso] = {
      year: data.year,
      source: `https://inside.fifa.com/associations/${code}/referees`,
      officials: data.rows.filter((r) => r.length >= 6 && r[0]).map((r) => ({ name: r[0], role: r[3], since: r[4] ? Number(r[4]) : null, gender: /female/i.test(r[5]) ? "F" : "M" })),
    };
    log.push(`${iso} ${code} ${result[iso].officials.length} (${data.year})`);
  } catch (e) {
    result[iso] = null;
    log.push(`${iso} ${code} ERROR ${e.message.split("\n")[0]}`);
  }
  console.log(log.at(-1));
  await page.close();
  fs.writeFileSync(path.join(OUT, "referees.json"), JSON.stringify(result, null, 1));
}
await browser.close();
console.log("DONE");
