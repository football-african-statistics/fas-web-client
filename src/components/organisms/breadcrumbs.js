import { createContext, useContext, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { NAV_SECTIONS, sectionOf } from "./navSections";
import { AFRICA_COUNTRIES, AFRICA_BY_SLUG } from "../../features/map/data/africaCountries";
import { leaguesFor, findClub, clubSlug } from "../../features/country/data/countryLeagues";
import { coachOf } from "../../features/coaching/data/coachProfile";
import { findFifaReferee, displayName } from "../../features/directories/data/refereeProfile";
import { findAgent } from "../../features/directories/data/mockAgents";
import { SHORT_NAME, CLUB_CODES } from "../../features/competitions/data/international";
import { nationalityName } from "../../lib/nationality";

/*
 * Migas de pan (2026-10-20, sustituyen a la barra de sección SubNav): Inicio ›
 * sección › … › página actual. Los nombres salen de los datos que ya tiene el
 * cliente (países, ligas, clubes, entrenadores, árbitros FIFA, agentes). Lo
 * que solo se conoce al cargar la página (el nombre de un jugador, los equipos
 * de un partido) lo pone la propia página con `usePageCrumb(label)`.
 *
 * Cada miga: { label, to? } (sin `to`: texto, como la sección o la página actual).
 */

/** Nombre que pone la página actual en su última miga ({ path, label }). */
export const PageCrumbContext = createContext({ crumb: null, setCrumb: () => {} });

/** La página pone el nombre de su última miga (p. ej. el del jugador, cuando carga). */
export const usePageCrumb = (label) => {
  const { pathname } = useLocation();
  const { setCrumb } = useContext(PageCrumbContext);
  useEffect(() => {
    if (!label) return undefined;
    setCrumb({ path: pathname, label });
    return () => setCrumb((c) => (c?.path === pathname ? null : c));
  }, [label, pathname, setCrumb]);
};

const ITEMS = NAV_SECTIONS.flatMap((s) => [...s.groups.flatMap((g) => g.items.filter((it) => it.to)), ...(s.footer ? [s.footer] : [])].map((it) => ({ ...it, section: s })));
const itemAt = (to) => ITEMS.find((it) => it.to === to);

/** "mohamed-el-shenawy" → "Mohamed El Shenawy" (solo mientras la página no da el nombre real). */
const humanize = (slug) => decodeURIComponent(String(slug)).split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

/** Migas de una ruta. `t`: i18n; `lang`: idioma; `pageLabel`: nombre que dio la página. */
export const crumbsFor = (pathname, search, { t, lang = "en", pageLabel = null }) => {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/") return [];
  const seg = p.split("/").slice(1);
  const q = new URLSearchParams(search);
  const home = { label: t("breadcrumb.home", "Home"), to: "/" };
  const section = (id) => {
    const s = NAV_SECTIONS.find((x) => x.id === id);
    return s ? { label: t(s.labelKey) } : null;
  };
  const item = (to) => {
    const it = itemAt(to);
    return it ? { label: t(it.labelKey), to } : null;
  };
  const country = (iso) => ({ label: nationalityName(iso, lang) ?? AFRICA_COUNTRIES[iso]?.name ?? iso, iso });
  const current = (fallback) => ({ label: pageLabel ?? fallback });
  const trail = (...xs) => [home, ...xs.filter(Boolean)];

  // /country/:slug/…: país › liga › club › jugador / partido / resultados
  if (seg[0] === "country" && seg[1]) {
    const c = AFRICA_BY_SLUG[seg[1]];
    const base = `/country/${seg[1]}`;
    const ctry = c ? { ...country(c.iso), to: base } : { label: humanize(seg[1]), to: base };
    if (seg.length === 2) return trail(section("competitions"), { label: ctry.label });
    if (seg[2] === "league") {
      const league = leaguesFor(c?.iso)?.leagues.find((l) => l.id === seg[3]);
      const lg = { label: league?.name ?? seg[3], to: `${base}/league/${seg[3]}` };
      if (!seg[4]) return trail(section("competitions"), ctry, { label: lg.label });
      return trail(section("competitions"), ctry, lg, current(t(`breadcrumb.leagueSection.${seg[4]}`, humanize(seg[4]))));
    }
    if (seg[2] === "club" && seg[3]) {
      const club = c ? findClub(c.iso, seg[3]) : null;
      const lg = club ? { label: club.league.name, to: `${base}/league/${club.league.id}` } : null;
      const cl = { label: club?.name ?? humanize(seg[3]), to: `${base}/club/${seg[3]}` };
      if (!seg[4]) return trail(section("teams"), ctry, lg, { label: cl.label });
      if (seg[4] === "results") return trail(section("teams"), ctry, lg, cl, current(t("breadcrumb.results", "Results")));
      if (seg[4] === "match") return trail(section("data"), ctry, lg, cl, current(t("breadcrumb.match", "Match")));
      if (seg[4] === "player") return trail(section("players"), ctry, lg, cl, current(humanize(seg[5] ?? "")));
    }
  }

  // Selecciones y sus convocados
  if (seg[0] === "national-teams" && seg[1]) {
    const iso = seg[1].toUpperCase();
    const women = q.get("gender") === "women";
    const list = item(women ? "/national-teams?gender=women" : "/national-teams");
    const team = { label: `${country(iso).label}${women ? ` · ${t("nationalTeams.gender.women", "Women")}` : ""}`, to: `/national-teams/${iso}${women ? "?gender=women" : ""}` };
    if (seg[2] === "player") return trail(section("players"), list, team, current(humanize(seg[3] ?? "")));
    return trail(section("teams"), list, { label: team.label });
  }

  // Entrenador de un club
  if (seg[0] === "coaches" && seg[1] && seg[2]) {
    const iso = seg[1].toUpperCase();
    const rec = coachOf(iso, seg[2]);
    const slug = AFRICA_COUNTRIES[iso]?.slug;
    const cl = rec ? { label: rec.club.name, to: slug ? `/country/${slug}/club/${clubSlug(rec.club.name)}` : undefined } : null;
    return trail(section("players"), item("/coaches"), cl, current(rec?.name ?? humanize(seg[2])));
  }

  // Árbitro FIFA y agente: lista › país › persona
  if (seg[0] === "referees" && seg[1] === "fifa" && seg[2] && seg[3]) {
    const iso = seg[2].toUpperCase();
    const ref = findFifaReferee(iso, seg[3]);
    return trail(section("players"), item("/referees"), { label: country(iso).label }, current(ref ? displayName(ref.name) : humanize(seg[3])));
  }
  if (seg[0] === "agents" && seg[1] && seg[2]) {
    const iso = seg[1].toUpperCase();
    return trail(section("players"), item("/agents"), { label: country(iso).label }, current(findAgent(iso, seg[2])?.name ?? humanize(seg[2])));
  }

  // Competiciones internacionales
  if (seg[0] === "international") {
    const club = seg[1] ? CLUB_CODES.includes(seg[1]) : q.get("kind") === "club";
    const list = club
      ? { label: t("intlComp.clubTitle", "Club international competitions"), to: "/international?kind=club" }
      : { label: t("intlComp.nationalTitle", "National team international competitions"), to: "/international?kind=national" };
    if (!seg[1]) return trail(section("competitions"), { label: list.label });
    return trail(section("competitions"), list, current(SHORT_NAME[seg[1]] ?? humanize(seg[1])));
  }

  if (seg[0] === "abroad" && seg[1]) {
    return trail(section("players"), item("/abroad"), current(t(`abroadHub.regions.${seg[1]}`, humanize(seg[1]))));
  }

  // Páginas antiguas de entrenador (API) y convocatoria de una selección
  if (["coach", "coach-history", "coach-scores", "tactical-attributes"].includes(seg[0])) {
    return trail(section("players"), item("/coaches"), current(t(`breadcrumb.page.${seg[0]}`, humanize(seg[0]))));
  }
  if (seg[0] === "national-squad") return trail(section("teams"), item("/national-teams"), current(t("breadcrumb.page.national-squad", "Squad")));

  // Panel del usuario: Mi panel › mensajes, ofertas, cuenta… o el panel de su rol
  if (seg[0] === "dashboard") {
    const panel = { label: t("topnav.myDashboard", "My dashboard"), to: "/dashboard" };
    if (!seg[1]) return trail({ label: panel.label });
    const own = ["messages", "offers", "notifications", "account"].includes(seg[1]);
    return trail(panel, current(own ? t(`breadcrumb.page.${seg[1]}`) : t(`auth.roles.${seg[1]}`, humanize(seg[1]))));
  }
  if (seg[0] === "internal") return trail(current(t("breadcrumb.page.internal", "Control panel")));

  // Botón directo de la barra (Traspasos, Valor de mercado, Noticias, FAS TV)
  const direct = NAV_SECTIONS.find((s) => !s.groups.length && s.to === p);
  if (direct) return trail({ label: t(direct.labelKey) });
  const directParent = NAV_SECTIONS.find((s) => !s.groups.length && p.startsWith(`${s.to}/`));
  if (directParent) return trail({ label: t(directParent.labelKey), to: directParent.to }, current(t("breadcrumb.detail", "Details")));

  // Página del menú (Clubes, Partidos, Noticias…): sección › página
  const own = itemAt(`${p}${search}`) ?? itemAt(p);
  if (own) return trail(section(own.section.id), { label: t(own.labelKey) });

  // Ficha bajo una página del menú (/news/:id, /academies/:id, /abroad/:region…): sección › página › ficha
  const parent = itemAt(`/${seg[0]}`) ?? (seg[0] === "match" || seg[0] === "match-event" ? itemAt("/matches") : null) ?? (seg[0] === "league" ? itemAt("/leagues") : null);
  if (parent && seg.length > 1) return trail(section(parent.section.id), item(parent.to), current(t("breadcrumb.detail", "Details")));

  // Fuera de las secciones (favoritos, membresía, ayuda…)
  const sec = sectionOf(p);
  const known = t(`breadcrumb.page.${seg[0]}`, { defaultValue: "" });
  return trail(sec ? section(sec) : null, current(known || t("breadcrumb.notFound", "Page not found")));
};
