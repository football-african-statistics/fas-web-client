import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import { useGlobalSearch } from "../hooks/useSearch";
import { useCompetitionsSearch } from "../../competitions/hooks/useCompetitions";
import { useValuedPlayers } from "../../marketValue/data/marketValue";
import { useNews } from "../../news/data/useNews";
import { newsText } from "../../news/components/newsText";
import { agentsOf, agentPath } from "../../directories/data/mockAgents";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { fullName } from "../../../lib/entityFormat";
import { staticEntries, playerEntries, searchEntries, matchScore, fold } from "../data/searchIndex";

const ORDER = ["players", "teams", "coaches", "competitions", "countries", "referees", "agents", "news"];

/**
 * Búsqueda global (`/search?q=`). Busca en los mismos registros que se ven al
 * navegar (data/searchIndex.js): jugadores, clubes, ligas, países, entrenadores,
 * árbitros FIFA, agentes y noticias, y cada resultado abre la misma ficha a la
 * que se llega desde el club, la liga o el país. Los registros de la API que no
 * están aún en esas páginas (`search`, `competitionsSearch`) se añaden al final
 * de su grupo. Nombres con o sin tildes; el nombre exacto sale primero.
 */
const SearchPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const term = q.trim();
  const active = term.length >= 2;

  const players = useValuedPlayers();
  const api = useGlobalSearch(term);
  const competitions = useCompetitionsSearch(term);
  const news = useNews();

  // El índice se rehace cuando llegan los jugadores (que también cargan las ligas y clubes de la API).
  const entries = useMemo(() => {
    const agents = AFRICA_COUNTRY_LIST.flatMap((c) => agentsOf(c.iso).map((a) => ({ type: "agents", key: `agent|${c.iso}|${a.id}`, text: a.name, sub: a.agency ?? c.name, to: agentPath(c.iso, a.id) })));
    return [...playerEntries(players.data ?? [], lang), ...staticEntries(lang, t), ...agents];
  }, [players.data, lang, t]);

  const groups = useMemo(() => {
    if (!active) return [];
    const found = searchEntries(entries, term);
    // `filter`: false para la API, que ya devuelve lo que coincide (también por otros campos).
    const add = (type, items, filter = true) => {
      const g = found.get(type) ?? { items: [], total: 0 };
      const known = new Set(g.items.map((e) => fold(e.text)));
      const extra = items.filter((e) => (!filter || matchScore(e.text, term)) && !known.has(fold(e.text)));
      found.set(type, { items: [...g.items, ...extra], total: g.total + extra.length });
    };
    const res = api.data ?? { players: [], teams: [], coaches: [] };
    add("players", res.players.map((p) => ({ key: `api|${p.id}`, text: fullName(p), to: `/player/${p.id}` })), false);
    add("teams", res.teams.map((tm) => ({ key: `api|${tm.id}`, text: tm.name, to: tm.isNationalTeam ? `/national-squad/${tm.id}` : `/club?team=${tm.id}` })), false);
    add("coaches", res.coaches.map((c) => ({ key: `api|${c.id}`, text: fullName(c), to: `/coach?coach=${c.id}` })), false);
    add("competitions", (competitions.data ?? []).map((c) => ({ key: `api|${c.id}`, text: c.name, to: `/league/${c.id}` })), false);
    add("news", news.map((n) => ({ key: `news|${n.id}`, text: newsText(n, t, lang).title, to: `/news/${n.id}` })));
    return ORDER.filter((k) => found.get(k)?.items.length).map((k) => ({ type: k, ...found.get(k) }));
  }, [active, entries, term, api.data, competitions.data, news, t, lang]);

  const total = groups.reduce((n, g) => n + g.total, 0);
  const searching = players.isLoading || api.isFetching || competitions.isFetching;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("search.eyebrow", "Search")}
        title={`🔎 ${t("search.title", "Search FAS")}`}
        subtitle={t("search.sub", "Find countries, leagues, clubs, players, coaches, referees, agents and news.")}
      />
      <div className="wrap">
        <input
          className="dash-input"
          style={{ maxWidth: 480, marginBottom: 20 }}
          value={q}
          autoFocus
          aria-label={t("search.eyebrow", "Search")}
          placeholder={t("search.placeholder", "Search…")}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        />

        {active && (
          <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }} role="status">
            {searching && !total ? t("search.searching", "Searching…") : t("search.count", { count: total, q: term, defaultValue: "{{count}} results for “{{q}}”." })}
          </div>
        )}

        {groups.map((g) => (
          <Card key={g.type} style={{ marginBottom: 12, maxWidth: 720 }}>
            <CardHead title={`${t(`search.groups.${g.type}`, g.type)} · ${g.total}`} />
            <div style={{ padding: "4px 14px 12px" }}>
              {g.items.map((it) => (
                <Link key={it.key} to={it.to} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: "1px solid var(--border)", color: "var(--text)", textDecoration: "none", fontSize: 13 }}>
                  <span style={{ fontWeight: 700 }}>{it.text}</span>
                  {it.sub && <span style={{ color: "var(--text3)", fontSize: "var(--fs-sm)", textAlign: "right" }}>{it.sub}</span>}
                </Link>
              ))}
            </div>
          </Card>
        ))}

        {active && !searching && total === 0 && <div className="dash-empty">{t("search.none", "No results. Try another term.")}</div>}
      </div>
    </div>
  );
};

export default SearchPage;
