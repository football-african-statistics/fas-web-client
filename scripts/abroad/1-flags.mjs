// Banderas de los países donde juegan los convocados africanos fuera de África
// (flagcdn.com, banderas de dominio público) → public/flags/<iso>.png (80 px de ancho,
// como las de los países africanos). Inglaterra, Escocia, Gales e Irlanda del Norte: gb-*.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { HOST_ISOS } = await import(pathToFileURL(path.resolve("src/features/abroad/data/hosts.js")).href);
const FILE = { ENG: "gb-eng", SCO: "gb-sct", WAL: "gb-wls", NIR: "gb-nir" };
const dir = path.resolve("public/flags");
let n = 0;
for (const iso of HOST_ISOS) {
  const code = FILE[iso] ?? iso.toLowerCase();
  const dest = path.join(dir, `${code}.png`);
  if (fs.existsSync(dest)) continue;
  const r = await fetch(`https://flagcdn.com/w80/${code}.png`).catch(() => null);
  if (!r?.ok) { console.log("sin bandera", iso); continue; }
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  n++;
  await new Promise((res) => setTimeout(res, 100));
}
console.log("banderas nuevas:", n);
