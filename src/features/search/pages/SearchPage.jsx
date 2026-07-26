import { useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import {
  selectCountries, selectLeagues, selectClubs, selectPlayers,
  selectStaff, selectAgents, selectPublishedNews,
} from "../../../app/slices/dataSlice";

/**
 * Búsqueda global sobre el contenido del store (mock). Agrupa resultados por
 * tipo y enlaza a la sección correspondiente. Lee el término de ?q=.
 */
const SearchPage = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const term = q.trim().toLowerCase();

  const countries = useSelector(selectCountries);
  const leagues = useSelector(selectLeagues);
  const clubs = useSelector(selectClubs);
  const players = useSelector(selectPlayers);
  const staff = useSelector(selectStaff);
  const agents = useSelector(selectAgents);
  const news = useSelector(selectPublishedNews);

  const groups = useMemo(() => {
    if (!term) return [];
    const has = (s) => (s || "").toLowerCase().includes(term);
    return [
      { label: "Countries", to: "/country", items: countries.filter((c) => has(c.name)).map((c) => c.name) },
      { label: "Leagues", to: "/league", items: leagues.filter((l) => has(l.name)).map((l) => l.name) },
      { label: "Clubs", to: "/club", items: clubs.filter((c) => has(c.name)).map((c) => c.name) },
      { label: "Players", to: "/player", items: players.filter((p) => has(p.name)).map((p) => p.name) },
      { label: "Coaches", to: "/coach", items: staff.filter((s) => s.type === "coach" && has(s.name)).map((s) => s.name) },
      { label: "Referees", to: "/referees", items: staff.filter((s) => s.type === "referee" && has(s.name)).map((s) => s.name) },
      { label: "Agents", to: "/agents", items: agents.filter((a) => has(a.name)).map((a) => a.name) },
      { label: "News", to: "/news", items: news.filter((n) => has(n.title)).map((n) => n.title) },
    ].filter((g) => g.items.length > 0);
  }, [term, countries, leagues, clubs, players, staff, agents, news]);

  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#02120a 0%,#04180e 100%)" }}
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

        {term && <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }}>{total} result{total === 1 ? "" : "s"} for “{q}”.</div>}

        {groups.map((g) => (
          <Card key={g.label} style={{ marginBottom: 12, maxWidth: 720 }}>
            <CardHead title={g.label} />
            <div style={{ padding: "4px 14px 12px" }}>
              {g.items.map((it) => (
                <Link key={it} to={g.to} style={{ display: "block", padding: "8px 0", borderBottom: "1px solid var(--border)", color: "var(--text)", textDecoration: "none", fontSize: 13 }}>
                  {it}
                </Link>
              ))}
            </div>
          </Card>
        ))}

        {term && total === 0 && <div className="dash-empty">No results. Try another term.</div>}
      </div>
    </div>
  );
};

export default SearchPage;
