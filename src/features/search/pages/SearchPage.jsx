import { useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import { selectCountries, selectStaff, selectAgents } from "../../../app/slices/dataSlice";
import { usePublishedNews } from "../../news/hooks/useNewsApi";
import { useGlobalSearch } from "../hooks/useSearch";
import { useCompetitionsSearch } from "../../competitions/hooks/useCompetitions";
import { fullName } from "../../../lib/entityFormat";

/**
 * Búsqueda global. Jugadores, equipos y entrenadores salen de la API (`search`)
 * y las competiciones de `competitionsSearch`; las noticias son las publicadas
 * de `news`. Países, árbitros y agentes se siguen buscando en el store local
 * (la API no los indexa). Lee el término de ?q=. Cada resultado enlaza a su ficha cuando existe la ruta.
 */
const SearchPage = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const term = q.trim().toLowerCase();

  const api = useGlobalSearch(term);
  const competitions = useCompetitionsSearch(term);
  const countries = useSelector(selectCountries);
  const staff = useSelector(selectStaff);
  const agents = useSelector(selectAgents);
  const publishedNews = usePublishedNews({ enabled: term.length >= 2 });
  const news = publishedNews.data?.items;

  const groups = useMemo(() => {
    if (!term) return [];
    const has = (s) => (s || "").toLowerCase().includes(term);
    const res = api.data ?? { players: [], teams: [], coaches: [] };
    return [
      { label: "Players", items: res.players.map((p) => ({ key: p.id, text: fullName(p), to: `/player/${p.id}` })) },
      { label: "Teams", items: res.teams.map((tm) => ({
        key: tm.id,
        text: tm.name,
        to: tm.isNationalTeam ? `/national-squad/${tm.id}` : `/club?team=${tm.id}`,
      })) },
      { label: "Coaches", items: res.coaches.map((c) => ({ key: c.id, text: fullName(c), to: `/coach?coach=${c.id}` })) },
      { label: "Competitions", items: (competitions.data ?? []).map((c) => ({ key: c.id, text: c.name, to: `/league/${c.id}` })) },
      { label: "Countries", items: countries.filter((c) => has(c.name)).map((c) => ({ key: c.id, text: c.name, to: "/country" })) },
      { label: "Referees", items: staff.filter((s) => s.type === "referee" && has(s.name)).map((s) => ({ key: s.id ?? s.name, text: s.name, to: "/referees" })) },
      { label: "Agents", items: agents.filter((a) => has(a.name)).map((a) => ({ key: a.id ?? a.name, text: a.name, to: "/agents" })) },
      { label: "News", items: (news ?? []).filter((n) => n.status === "PUBLISHED" && has(n.title)).map((n) => ({ key: n.id, text: n.title, to: `/news/${n.id}` })) },
    ].filter((g) => g.items.length > 0);
  }, [term, api.data, competitions.data, countries, staff, agents, news]);

  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const searching = api.isFetching || competitions.isFetching;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("search.eyebrow", "Search")}
        title="🔎 Search FAS"
        subtitle={t("search.sub", "Find countries, leagues, clubs, players, coaches, referees, agents and news.")}
      />
      <div className="wrap">
        <input
          className="dash-input"
          style={{ maxWidth: 480, marginBottom: 20 }}
          value={q}
          autoFocus
          placeholder="Search…"
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})}
        />

        {term && (
          <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }}>
            {searching ? "Searching…" : `${total} result${total === 1 ? "" : "s"} for “${q}”.`}
          </div>
        )}

        {groups.map((g) => (
          <Card key={g.label} style={{ marginBottom: 12, maxWidth: 720 }}>
            <CardHead title={g.label} />
            <div style={{ padding: "4px 14px 12px" }}>
              {g.items.map((it) => (
                <Link key={it.key} to={it.to} style={{ display: "block", padding: "8px 0", borderBottom: "1px solid var(--border)", color: "var(--text)", textDecoration: "none", fontSize: 13 }}>
                  {it.text}
                </Link>
              ))}
            </div>
          </Card>
        ))}

        {term && !searching && total === 0 && <div className="dash-empty">No results. Try another term.</div>}
      </div>
    </div>
  );
};

export default SearchPage;
