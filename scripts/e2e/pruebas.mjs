/**
 * Batería de pruebas de PRUEBAS.md (secciones 2 y 3) con Playwright, sin sesión de
 * administrador ni crear cuentas ni pagar. Necesita dos servidores de desarrollo:
 *   npx vite --port 5179 --strictPort
 *   VITE_API_DATA=off npx vite --port 5180 --strictPort   (para la prueba 2.7)
 * y Chrome instalado. Uso (desde la raíz del proyecto): node scripts/e2e/pruebas.mjs
 * Variables opcionales: E2E_BASE, E2E_BASE_OFF.
 */
import os from "node:os";
import { chromium, devices } from "playwright";
const S = os.tmpdir();
const BASE = process.env.E2E_BASE ?? "http://localhost:5179", BASE_OFF = process.env.E2E_BASE_OFF ?? "http://localhost:5180";
const results = [];
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
const pageErrors = [];
const newPage = async (c = ctx) => { const p = await c.newPage(); p.on("pageerror", (e) => pageErrors.push(`${p.url()}: ${e.message}`)); return p; };
const go = async (p, url, wait = 1500) => { await p.goto(url.startsWith("http") ? url : BASE + url, { waitUntil: "networkidle", timeout: 60000 }); await p.waitForTimeout(wait); };
const check = async (id, name, fn) => {
  try { const detail = await fn(); results.push({ id, name, ok: true, detail: detail ?? "" }); }
  catch (e) { results.push({ id, name, ok: false, detail: String(e.message ?? e).split("\n")[0].slice(0, 200) }); }
  console.log(`${results.at(-1).ok ? "PASS" : "FAIL"} ${id} ${name} ${results.at(-1).detail ? "— " + results.at(-1).detail : ""}`);
};
const assert = (c, msg) => { if (!c) throw new Error(msg); };
const tip = (p) => p.evaluate(() => { const el = [...document.querySelectorAll(".africa-globe div")].find((d) => /float-tooltip|scene-tooltip/.test(d.className)); return el && getComputedStyle(el).visibility !== "hidden" && el.offsetParent !== null ? el.innerText.split("\n")[0] : "-"; });

// espera a que arranquen los dos servidores
for (const url of [BASE, BASE_OFF]) for (let i = 0; i < 90; i++) { try { const r = await fetch(url); if (r.ok) break; } catch { /* aún arrancando */ } await new Promise((r) => setTimeout(r, 1000)); }
const p = await newPage();

/* ───────── 2. Commits del 24–25/11 ───────── */
await check("2.1", "Noticias: la lista carga y abre un artículo", async () => {
  await go(p, "/news", 3000);
  const links = p.locator("a[href^='/news/']");
  const n = await links.count(); assert(n > 0, "sin noticias");
  await links.first().click(); await p.waitForTimeout(2000);
  assert(/\/news\//.test(p.url()), "no abrió el artículo"); assert(await p.locator(".status-notFound").count() === 0, "artículo no encontrado");
  return `${n} enlaces de noticia`;
});
await check("2.2", "Cabecera de país con cifras propias (Camerún ≠ Nigeria)", async () => {
  const head = async (slug) => { await go(p, `/country/${slug}`, 4000); return (await p.locator("main").innerText()).slice(0, 700); };
  const cm = await head("cameroon"); const ng = await head("nigeria");
  assert(cm !== ng, "cabeceras iguales"); return "distintas";
});
await check("2.3", "Nigeria: ligas de la API y copa con etiqueta «Copa»", async () => {
  await go(p, "/country/nigeria", 1000); await p.locator("a[href*='/league/api-']").first().waitFor({ timeout: 30000 });
  const api = await p.locator("a[href*='/league/api-']").count(); assert(api >= 2, `solo ${api} ligas API`);
  const titles = await p.locator("a[href*='/league/api-']").evaluateAll((as) => as.map((a) => a.getAttribute("title") ?? a.querySelector("[title]")?.getAttribute("title") ?? ""));
  assert(titles.some((x) => /Copa/.test(x)), "sin etiqueta Copa: " + titles.join(" | "));
  return `${api} enlaces a ligas de la API`;
});
await check("2.4", "Club de la API con el mismo diseño, ☆ y plantilla", async () => {
  await go(p, "/country/nigeria/club/kano-lions-fc", 1000); await p.locator(".ch-hero").first().waitFor({ timeout: 30000 }); assert(await p.locator("button.fav-star").count() > 0, "sin ☆");
  await go(p, "/country/nigeria/club/kano-lions-fc?tab=squad", 1000); await p.locator("a[href*='/player/']").nth(5).waitFor({ timeout: 30000 });
  const players = await p.locator("a[href*='/player/']").count(); assert(players > 5, `plantilla con ${players}`);
  return `${players} jugadores`;
});
await check("2.5", "Ruta antigua /club?team= redirige a /country/…", async () => {
  await go(p, "/club?team=00000000-0000-4000-8000-a00000000003", 500); await p.waitForURL(/kano-lions-fc/, { timeout: 30000 });
  assert(new URL(p.url()).pathname === "/country/nigeria/club/kano-lions-fc", new URL(p.url()).pathname); return "kano-lions-fc";
});
for (const path of ["/player", "/club", "/matches", "/stats", "/compare"]) {
  await check("2.6", `${path} carga con el diseño del menú principal`, async () => {
    await go(p, path, 4000);
    assert(await p.locator(".status-error, .status-notFound").count() === 0, "mensaje de error");
    const txt = (await p.locator("main").innerText()).trim(); assert(txt.length > 200, "página casi vacía");
    return `${txt.length} caracteres`;
  });
}
await check("2.7", "VITE_API_DATA=off: solo datos públicos", async () => {
  const q = await newPage(); await go(q, BASE_OFF + "/country/nigeria", 8000);
  const api = await q.locator("a[href*='/league/api-']").count(); await q.close();
  assert(api === 0, `${api} ligas de la API`); return "0 ligas de la API";
});

/* ───────── 3. Trabajo del 03/12 ───────── */
await check("3.1", "Mapa: las 5 islas tienen polígono y en hover muestran su silueta con la bandera y su ficha", async () => {
  await go(p, "/", 4000);
  const out = [];
  for (const iso of ["SC", "MU", "KM", "CV", "ST"]) {
    const btn = p.locator(`button[data-iso=${iso}]`).first(); await btn.hover({ force: true }); await p.waitForTimeout(400);
    const shown = await p.evaluate((i) => { const r = document.querySelector(`div[data-iso=${i}]`); const s = r?.querySelector("[data-hover=shape]"); const c = r?.querySelector("[data-hover=card]"); return s?.style.display === "block" && !!s.querySelector("svg path[fill^=url]") && c?.style.display === "block"; }, iso);
    assert(shown, `${iso} sin silueta o sin ficha`); out.push(iso); await p.mouse.move(5, 5);
  }
  const geo = await (await fetch(BASE + "/geo/countries.geojson")).json();
  const isos = new Set(geo.features.map((f) => f.properties.ISO_A2));
  for (const i of ["SC", "MU", "KM", "CV", "ST"]) assert(isos.has(i), `${i} sin polígono`);
  return out.join(", ");
});
await check("3.2", "Mapa: Lesoto seleccionable desde Sudáfrica y abre su página", async () => {
  await go(p, "/", 5000);
  const box = await p.locator(".africa-globe").boundingBox();
  let zaPt = null, lsPt = null;
  // 1) un punto de Sudáfrica (barrido grueso); 2) Lesoto, barrido fino alrededor (es pequeño).
  for (let y = box.y + box.height * 0.6; y < box.y + box.height && !zaPt; y += 12) for (let x = box.x + box.width * 0.35; x < box.x + box.width * 0.75 && !zaPt; x += 12) {
    await p.mouse.move(x, y); await p.waitForTimeout(50); if (/Sudáfrica|South Africa/.test(await tip(p))) zaPt = [x, y];
  }
  // Como un usuario: con Sudáfrica ya elevada (ratón encima), buscar Lesoto alrededor.
  if (zaPt) for (let y = zaPt[1] - 20; y < zaPt[1] + 160 && !lsPt; y += 5) {
    await p.mouse.move(...zaPt, { steps: 3 }); await p.waitForTimeout(350);
    for (let x = zaPt[0]; x < zaPt[0] + 200 && !lsPt; x += 6) {
      await p.mouse.move(x, y); await p.waitForTimeout(40);
      // confirmar tras la animación de elevación (250 ms): sin esto se cogen posiciones intermedias
      if (/Lesoto|Lesotho/.test(await tip(p))) { await p.waitForTimeout(400); if (/Lesoto|Lesotho/.test(await tip(p))) lsPt = [x, y]; }
    }
  }
  assert(zaPt && lsPt, `no localizados: ZA ${zaPt} LS ${lsPt}`);
  await p.mouse.move(5, 5); await p.waitForTimeout(400);
  await p.mouse.move(...zaPt, { steps: 5 }); await p.waitForTimeout(700); const za = await tip(p);
  await p.mouse.move(...lsPt, { steps: 8 }); await p.waitForTimeout(700); const ls = await tip(p);
  assert(/Sudáfrica|South Africa/.test(za), `inicio: ${za}`); assert(/Lesoto|Lesotho/.test(ls), `destino: ${ls}`);
  await p.mouse.click(...lsPt); await p.waitForTimeout(1500);
  assert(new URL(p.url()).pathname === "/country/lesotho", p.url()); return `${za} → ${ls}`;
});
await check("3.3", "Portada sin 3D (?map=2d): 54 países, buscar «camerun» y abrir", async () => {
  await go(p, "/?map=2d", 2500);
  const n = await p.locator(".map-fallback-item").count(); assert(n === 54, `${n} países`);
  assert(await p.locator(".map-hero > *").count() >= 2, "sin barra lateral");
  await p.locator(".map-area input").fill("camerun"); await p.waitForTimeout(300);
  await p.locator(".map-fallback-item").first().click(); await p.waitForTimeout(1200);
  assert(new URL(p.url()).pathname === "/country/cameroon", p.url()); return "54 → Camerún";
});
await check("3.4", "FASCAST en el menú sin desbordar (1280–1920 px)", async () => {
  await go(p, "/fascast", 1500);
  const over = [];
  for (const w of [1280, 1366, 1440, 1600, 1920]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(200); over.push(await p.evaluate(() => { const n = document.querySelector(".fas-nav"); return n.scrollWidth - n.clientWidth; })); }
  await p.setViewportSize({ width: 1400, height: 900 });
  assert(over.every((x) => x <= 0), `desborde ${over.join("/")}`); assert(await p.getByRole("link", { name: "FASCAST" }).count() > 0, "sin botón"); return "0 px en todos";
});
await check("3.5", "FASCAST: episodio en la URL, ▶ «próximamente», temas → noticias", async () => {
  await go(p, "/fascast", 1500);
  await p.locator(".fastv-list .fastv-item").nth(3).click(); await p.waitForTimeout(400);
  assert(/ep=\d+/.test(p.url()), "sin ?ep="); await p.locator(".fascast-play").click();
  assert(await p.locator(".fascast-soon").count() === 1, "sin aviso");
  assert(await p.locator(".fascast-topics a[href^='/news/']").count() > 0, "temas sin enlace");
  return new URL(p.url()).search;
});
let agbasiPath = "/country/ghana/club/hearts-of-oak/player/solomon-agbasi";
await check("3.6", "Búsqueda «Solomon Agbasi»: 1 resultado y la misma ficha que desde el club", async () => {
  await go(p, "/country/ghana/club/hearts-of-oak?tab=squad", 2500);
  await p.getByText("Solomon Agbasi").first().click(); await p.waitForTimeout(2000); agbasiPath = new URL(p.url()).pathname;
  await go(p, "/", 1500); await p.locator(".nav-search-btn").click(); await p.locator(".nav-search-pop .nav-search").fill("Solomon Agbasi"); await p.keyboard.press("Enter"); await p.waitForTimeout(6000);
  const links = p.getByRole("link", { name: /^Solomon Agbasi/ }); assert(await links.count() === 1, `${await links.count()} resultados`);
  assert(await links.first().getAttribute("href") === agbasiPath, "otra ficha"); return agbasiPath;
});
await check("3.7", "Búsqueda: «cote», «Young Africans» y «Hearts of Oak»", async () => {
  await go(p, "/search?q=cote", 6000); const c = await p.locator("a[href='/country/ivory-coast']").count();
  await go(p, "/search?q=Young%20Africans", 4000); const ya = await p.locator("a[href$='/club/young-africans']").evaluateAll((as) => as.map((a) => a.getAttribute("href").split("/")[2]));
  await go(p, "/search?q=Hearts%20of%20Oak", 4000); const h = await p.locator("a[href='/country/ghana/club/hearts-of-oak']").count();
  assert(c > 0, "sin país"); assert(ya.includes("tanzania") && ya.includes("namibia"), ya.join()); assert(h > 0, "sin club");
  return `Young Africans: ${ya.join(", ")}`;
});
await check("3.8", "⚖️ en la ficha de Agbasi abre la comparación con él elegido", async () => {
  await go(p, agbasiPath, 2500); await p.getByRole("link", { name: /Comparar a|Compare/ }).click(); await p.waitForTimeout(6000);
  const head = await p.locator(".card-head").first().innerText(); assert(/SOLOMON AGBASI/i.test(head), head);
  assert(/a=GH%7CHearts|a=GH\|Hearts/.test(p.url()), p.url()); return head.split("\n")[0];
});
await check("3.9", "Porteros → Ver más → ficha → Atrás: misma lista y posición", async () => {
  await go(p, "/player", 2500);
  await p.getByLabel(/Posición|Position/).selectOption("GK"); await p.waitForTimeout(400);
  await p.getByRole("button", { name: /Ver más|Show more/ }).click(); await p.waitForTimeout(400);
  const tile = p.locator(".player-grid a").nth(60); await tile.hover(); const y = await p.evaluate(() => scrollY);
  const before = p.url(); await tile.click(); await p.waitForTimeout(2000); await p.goBack(); await p.waitForTimeout(2000);
  const y2 = await p.evaluate(() => scrollY); const n = await p.locator(".player-grid > *").count();
  assert(p.url() === before, `${p.url()} ≠ ${before}`); assert(n === 96, `${n} jugadores`); assert(Math.abs(y2 - y) < 5, `scroll ${y2} ≠ ${y}`);
  return `${new URL(before).search}, scroll ${y2}`;
});
await check("3.10", "Clasificación histórica 2025–26 se conserva al recargar", async () => {
  await go(p, "/country/ghana/league/gh-d1?tab=standings", 2000);
  await p.getByRole("tab", { name: /2025–26/ }).click(); await p.waitForTimeout(400); await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  assert(await p.getByRole("tab", { name: /2025–26/, selected: true }).count() === 1, "otra temporada"); return decodeURIComponent(new URL(p.url()).search);
});
await check("3.11", "Valor de mercado femenino: «Solo femenino», títulos y pestaña conservada", async () => {
  await go(p, "/market-value?tab=players", 5000);
  await p.getByRole("tab", { name: /^Femenino$|^Women$/ }).click(); await p.waitForTimeout(1500);
  assert(/tab=players/.test(p.url()) && /gender=women/.test(p.url()), p.url());
  assert(/Solo femenino|Women only/.test(await p.locator(".ch-name").first().locator("xpath=..").innerText()), "sin subtítulo");
  await go(p, "/market-value?gender=women", 4000); const heads = (await p.locator(".card-head").allInnerTexts()).join(" / ");
  assert(/TOP 20 · FEMENINO/i.test(heads), heads); return heads.slice(0, 90);
});
await check("3.12", "Ficha inexistente: «no encontrado» con Buscar/Volver/Inicio", async () => {
  await go(p, "/country/ghana/club/hearts-of-oak/player/solomon-agbasy", 3000);
  const t = await p.locator(".status-notFound").innerText(); assert(/no encontrado/i.test(t) && /solomon agbasy/.test(t) && /Volver/.test(t) && /Inicio/.test(t), t); return "ok";
});
await check("3.13", "API caída: aviso amarillo que desaparece al volver", async () => {
  const q = await newPage(); await q.route("**/graphql", (r) => r.abort());
  await go(q, "/news", 3000); const shown = await q.locator(".api-banner").count();
  await q.unroute("**/graphql"); await go(q, "/news", 3000); const after = await q.locator(".api-banner").count(); await q.close();
  assert(shown === 1, "sin aviso"); assert(after === 0, "el aviso sigue"); return "aparece y desaparece";
});
await check("3.14", "Scout: /membership → checkout; mensual y recarga conservan el plan", async () => {
  const q = await newPage(); await q.route("**/api.ipify.org/**", (r) => r.abort());
  await go(q, "/membership", 2500);
  await q.locator(".card").filter({ has: q.locator(".card-title", { hasText: /Scout|Ojeador/i }) }).filter({ has: q.locator("button") }).first().getByRole("button").first().click(); await q.waitForTimeout(2500);
  assert(/\/checkout\?plan=SCOUTS/.test(q.url()), q.url());
  await q.getByRole("radio", { name: /Mensual|Monthly/ }).click({ force: true }); await q.waitForTimeout(300); await q.reload({ waitUntil: "networkidle" }); await q.waitForTimeout(2500);
  const btn = await q.getByRole("button", { name: /Pagar|Pay/ }).innerText(); const plan = await q.getByText(/^Scouts$/).count(); await q.close();
  assert(plan > 0 && /15/.test(btn), `${plan} · ${btn}`); return btn;
});
await check("3.15", "Registro con ?plan=SCOUTS: Scout preseleccionado y 10 tipos", async () => {
  await go(p, "/register?plan=SCOUTS", 1500); const sel = p.locator("select[name=userType]");
  const n = (await sel.locator("option").count()) - 1; const v = await sel.inputValue(); assert(v === "scout" && n === 10, `${v}, ${n}`); return `${v}, ${n} tipos`;
});
await check("3.16", "Demo del ojeador: Ghana GK vs Nigeria GK, ☆ ambos, compartir y ver en móvil", async () => {
  await go(p, "/player?nat=NG&pos=GK", 2500); const ngName = (await p.locator(".player-grid a").first().innerText()).split("\n").find((l) => /[a-z]{3}/.test(l)).trim();
  await go(p, "/player", 2500); await p.getByLabel(/Selección|National team/).selectOption("GH"); await p.getByLabel(/Posición|Position/).selectOption("GK"); await p.waitForTimeout(600);
  assert(/nat=GH/.test(p.url()) && /pos=GK/.test(p.url()), p.url());
  await p.locator(".player-grid a").first().click(); await p.waitForTimeout(2500); await p.locator("button.fav-star").first().click();
  await p.getByRole("link", { name: /Comparar a|Compare/ }).click(); await p.waitForTimeout(5000);
  await p.getByLabel(/Jugador 2|Player 2/).fill(ngName); await p.waitForTimeout(500); await p.locator(".card button").filter({ hasText: ngName }).first().click(); await p.waitForTimeout(800);
  const cmpUrl = p.url(); const head = (await p.locator(".card-head").first().innerText()).split("\n")[0];
  await p.locator("a[href*='/player/']").filter({ hasText: ngName }).first().click(); await p.waitForTimeout(2500); await p.locator("button.fav-star").first().click();
  await go(p, "/favorites", 1000); const favs = await p.locator("body").innerText(); const [ghName] = head.split(" · ");
  assert(favs.toLowerCase().includes(ngName.toLowerCase()) && favs.toLowerCase().includes(ghName.toLowerCase()), "favoritos incompletos");
  await go(p, cmpUrl, 5000); await p.getByRole("button", { name: /Compartir|Share/ }).click(); await p.waitForTimeout(400);
  const copied = await p.evaluate(() => navigator.clipboard.readText()); assert(copied === cmpUrl, "enlace distinto");
  const mob = await b.newContext({ ...devices["iPhone 13"] }); const m = await newPage(mob); await go(m, copied, 6000);
  const mh = (await m.locator(".card-head").first().innerText()).split("\n")[0]; const ov = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await m.screenshot({ path: `${S}/demo-movil.png` }); await mob.close();
  assert(mh === head, `${mh} ≠ ${head}`); assert(ov <= 0, `desborde ${ov}`); return head;
});
await check("3.17", "Otro idioma (inglés): textos nuevos traducidos", async () => {
  await go(p, "/fascast", 1500); await p.locator(".lang-switcher").selectOption("en"); await p.waitForTimeout(800);
  const t = await p.locator("main").innerText(); await p.locator(".lang-switcher").selectOption("es"); await p.waitForTimeout(300);
  assert(/episodes/i.test(t) && /all seasons/i.test(t), "sin traducir"); return "Episodes / All seasons";
});

console.log("\n=== RESUMEN ===");
console.log(`${results.filter((r) => r.ok).length}/${results.length} pruebas superadas`);
for (const r of results.filter((x) => !x.ok)) console.log(`FALLA ${r.id} ${r.name}: ${r.detail}`);
console.log("Errores de página:", pageErrors.length ? pageErrors.slice(0, 5) : "ninguno");
await b.close();
process.exit(results.every((r) => r.ok) ? 0 : 1);
