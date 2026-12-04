/*
 * Navegación principal en 5 secciones (2026-10-05): Competiciones, Equipos,
 * Jugadores, Datos y Noticias. Desde 2026-10-20, además, botones directos
 * (sin desplegable, `groups: []`): Traspasos, Valor de mercado, Noticias y FAS TV. La usan la barra principal (TopNav, con los
 * desplegables) y la barra de sección (SubNav, con las opciones de la
 * sección en la que se está). La navegación anterior está en legacy-nav/.
 *
 * Cada sección: { id, labelKey, to, groups: [{ titleKey?, items: [{ to,
 * icon, labelKey, subKey?, child? } | { headKey }] }], footer?, subnav? }.
 * `child`: opción hija de la anterior (sangrada, p. ej. Árbitros FIFA). `headKey`:
 * subtítulo dentro del grupo (p. ej. los tipos de competición de selecciones). `subnav`: opciones de la
 * barra de sección cuando no caben todas las del desplegable ({ to, labelKey,
 * match?(pathname, search) }). `sectionOf(pathname)` dice a qué
 * sección pertenece una ruta (la más específica primero: la ficha de un
 * jugador de un club es de Jugadores aunque esté bajo /country/.../club).
 */

export const NAV_SECTIONS = [
  {
    id: "competitions",
    labelKey: "nav2.competitions",
    to: "/international",
    groups: [
      {
        titleKey: "nav2.nationalLeagues",
        items: [
          { to: "/", icon: "🌍", labelKey: "nav2.countriesMap" },
          { to: "/leagues", icon: "📋", labelKey: "nav2.allLeagues" },
          { to: "/women", icon: "⚽", labelKey: "nav2.women" },
        ],
      },
      {
        titleKey: "nav2.nationalTeamComps",
        items: [
          { headKey: "intlComp.type.finals" },
          { to: "/international/afcon", icon: "🏆", labelKey: "nav2.afcon" },
          { to: "/international/chan", icon: "🎖", labelKey: "nav2.chan" },
          { headKey: "intlComp.type.qualifiers" },
          { to: "/international/afcon-q", icon: "📋", labelKey: "nav2.afconQ" },
          { to: "/international/wc-qualifiers", icon: "🌏", labelKey: "nav2.wcq" },
          { headKey: "intlComp.type.women" },
          { to: "/international/wafcon", icon: "👩", labelKey: "nav2.wafcon" },
        ],
      },
      {
        titleKey: "nav2.clubComps",
        items: [
          { headKey: "intlComp.type.men" },
          { to: "/international/caf-cl", icon: "⭐", labelKey: "nav2.cafCl" },
          { to: "/international/caf-conf", icon: "🥈", labelKey: "nav2.cafConf" },
          { headKey: "intlComp.type.women" },
          { to: "/international/caf-wcl", icon: "👩", labelKey: "nav2.cafWcl" },
        ],
      },
    ],
    subnav: [
      { to: "/", labelKey: "nav2.countriesMap" },
      { to: "/leagues", labelKey: "nav2.allLeagues", match: (p) => p === "/leagues" || p.startsWith("/country/") },
      { to: "/international?kind=national", labelKey: "nav2.nationalTeamComps", match: (p, q) => /^\/international\/(afcon|afcon-q|wc-qualifiers|chan|wafcon)$/.test(p) || /kind=national/.test(q) },
      { to: "/international?kind=club", labelKey: "nav2.clubComps", match: (p, q) => /^\/international\/(caf-cl|caf-conf|caf-wcl)$/.test(p) || /kind=club/.test(q) },
      { to: "/women", labelKey: "nav2.women" },
      { to: "/international", labelKey: "nav2.allCompetitions", match: (p, q) => p === "/international" && !/kind=/.test(q) },
    ],
  },
  {
    id: "teams",
    labelKey: "nav2.teams",
    to: "/club",
    groups: [{
      items: [
        { to: "/club", icon: "🏟", labelKey: "nav2.clubs", subKey: "nav2.clubsSub" },
        { to: "/national-teams", icon: "🛡", labelKey: "nav2.nationalTeams", subKey: "nav2.nationalTeamsSub" },
        { to: "/national-teams?gender=women", icon: "👩", labelKey: "nav2.womenTeams", subKey: "nav2.womenTeamsSub" },
        { to: "/academies", icon: "🎓", labelKey: "nav2.academies", subKey: "nav2.academiesSub" },
      ],
    }],
  },
  {
    id: "players",
    labelKey: "nav2.players",
    to: "/player",
    groups: [{
      items: [
        { to: "/player", icon: "👤", labelKey: "nav2.playersAll", subKey: "nav2.playersAllSub" },
        { to: "/international-players", icon: "🌍", labelKey: "nav2.intlPlayers", subKey: "nav2.intlPlayersSub" },
        { to: "/abroad", icon: "✈️", labelKey: "nav2.abroad", subKey: "nav2.abroadSub" },
        { to: "/coaches", icon: "🧑‍💼", labelKey: "nav2.coaches", subKey: "nav2.coachesSub" },
        { to: "/national-coaches", icon: "📋", labelKey: "nav2.natCoaches", subKey: "nav2.natCoachesSub" },
        { to: "/referees", icon: "🟨", labelKey: "nav2.referees", subKey: "nav2.refereesSub" },
        { to: "/referees?type=fifa", icon: "🌐", labelKey: "nav2.refereesFifa", child: true },
        { to: "/referees?type=national", icon: "🏳️", labelKey: "nav2.refereesNational", child: true },
        { to: "/agents", icon: "🤝", labelKey: "nav2.agents", subKey: "nav2.agentsSub" },
      ],
    }],
  },
  {
    id: "data",
    labelKey: "nav2.data",
    to: "/matches",
    groups: [{
      items: [
        { to: "/matches", icon: "📅", labelKey: "nav2.matches", subKey: "nav2.matchesSub" },
        { to: "/stats", icon: "📈", labelKey: "nav2.stats", subKey: "nav2.statsSub" },
        { to: "/compare", icon: "⚖️", labelKey: "nav2.compare", subKey: "nav2.compareSub" },
      ],
    }],
  },
  // Botones directos, sin desplegable
  { id: "transfers", labelKey: "nav2.transfers", to: "/transfers", groups: [] },
  { id: "marketValue", labelKey: "nav2.marketValue", to: "/market-value", groups: [] },
  { id: "news", labelKey: "nav2.news", to: "/news", groups: [] },
  { id: "fastv", labelKey: "nav2.fasTv", to: "/fas-tv", groups: [] },
  { id: "fascast", labelKey: "nav2.fascast", to: "/fascast", groups: [] },
];

const under = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/** Sección de una ruta, o null (inicio, soporte, membresía…). */
export const sectionOf = (pathname) => {
  const p = pathname.replace(/\/+$/, "") || "/";
  // Personas: jugadores (también los de un club o una selección), entrenadores, árbitros, agentes, extranjero.
  if (/^\/country\/[^/]+\/club\/[^/]+\/player\//.test(p) || /^\/national-teams\/[^/]+\/player\//.test(p)) return "players";
  if (["/player", "/international-players", "/national-coaches", "/abroad", "/coaches", "/coach", "/coach-history", "/coach-scores", "/tactical-attributes", "/referees", "/agents"].some((x) => under(p, x))) return "players";
  // Equipos: fichas de club (salvo sus partidos), clubes, selecciones y academias.
  if (/^\/country\/[^/]+\/club\/[^/]+\/match\//.test(p)) return "data";
  if (/^\/country\/[^/]+\/club\//.test(p) || ["/club", "/national-teams", "/national-squad", "/academies"].some((x) => under(p, x))) return "teams";
  if (["/matches", "/match", "/match-event", "/stats", "/compare"].some((x) => under(p, x))) return "data";
  if (under(p, "/transfers")) return "transfers";
  if (under(p, "/market-value")) return "marketValue";
  if (under(p, "/news")) return "news";
  if (under(p, "/fas-tv")) return "fastv";
  if (under(p, "/fascast")) return "fascast";
  if (["/international", "/club-international", "/leagues", "/league", "/country", "/women"].some((x) => under(p, x))) return "competitions";
  return null;
};

/** ¿La opción `to` es la página actual? (incluye su `?query` si la lleva). */
export const isItemActive = (to, pathname, search) => {
  const [path, query] = to.split("?");
  if (path === "/") return pathname === "/";
  const sameQuery = query ? search.replace(/^\?/, "").split("&").includes(query) : !/(^|[?&])gender=women/.test(search) || path !== "/national-teams";
  return (pathname === path || pathname.startsWith(`${path}/`)) && sameQuery;
};
