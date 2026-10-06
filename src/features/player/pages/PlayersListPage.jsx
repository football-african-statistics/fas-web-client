import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import PlayersByCountry from "../components/PlayersByCountry";
import FasPlayersDirectory from "../components/FasPlayersDirectory";
import { fullName, ageFromDob, formatValue } from "../../../lib/entityFormat";

const PAGE_SIZE = 25;
const POSITIONS = ["GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD"];
const SORTS = {
  name: (a, b) => fullName(a).localeCompare(fullName(b)),
  value: (a, b) => (b.marketValue ?? -1) - (a.marketValue ?? -1),
  age: (a, b) => String(b.dateOfBirth ?? "").localeCompare(String(a.dateOfBirth ?? "")),
};

/**
 * Directorio público de jugadores (API real). Se cargan todos los jugadores y
 * se filtra en cliente por nombre, posición y club (la API no tiene filtros en
 * `players`). Cada fila enlaza a su ficha en `/player/:id`. Mientras la API
 * no tenga jugadores, muestra los de FAS (FasPlayersDirectory: plantillas de
 * las ligas africanas y convocados en el extranjero), enlazados a sus fichas.
 */
const PlayersListPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [position, setPosition] = useState("");
  const [teamId, setTeamId] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);

  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const apiTeams = useTeams({ page: 1, limit: 500 });
  const teams = apiTeams.data?.items ?? [];
  const teamName = (id) => teams.find((tm) => tm.id === id)?.name;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (apiPlayers.data?.items ?? [])
      .filter((p) => !term || fullName(p).toLowerCase().includes(term))
      .filter((p) => !position || p.position === position)
      .filter((p) => !teamId || p.teamId === teamId)
      .sort(SORTS[sort]);
  }, [apiPlayers.data, q, position, teamId, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const clubsWithPlayers = teams.filter((tm) => (apiPlayers.data?.items ?? []).some((p) => p.teamId === tm.id));
  const reset = (setter) => (e) => { setter(e.target.value); setPage(1); };
  const noApi = !apiPlayers.isLoading && !(apiPlayers.data?.items?.length);

  return (
    <div>
      <PageHero
        eyebrow={t("nav.playersTitle", "Players")}
        title={`👤 ${t("nav.playersTitle", "Players")} Directory`}
        subtitle={noApi ? t("fasPlayers.sub", "African league squads and internationals playing abroad") : apiPlayers.data ? `${apiPlayers.data.meta?.total ?? filtered.length} ${t("pages.playersList.profiles", "profiles")}` : t("nav.playersSub", "Search across 48,000+ profiles")}
      />
      <div className="wrap">
        {noApi ? <FasPlayersDirectory /> : (<>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input className="dash-input" style={{ maxWidth: 260 }} aria-label="Search players" placeholder={t("pages.playersList.search", "Search by name…")} value={q} onChange={reset(setQ)} />
          <select className="dash-select" style={{ maxWidth: 180 }} aria-label="Position" value={position} onChange={reset(setPosition)}>
            <option value="">{t("pages.playersList.allPositions", "All positions")}</option>
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="dash-select" style={{ maxWidth: 220 }} aria-label="Club" value={teamId} onChange={reset(setTeamId)}>
            <option value="">{t("pages.playersList.allClubs", "All clubs")}</option>
            {clubsWithPlayers.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
          </select>
          <select className="dash-select" style={{ maxWidth: 180 }} aria-label="Sort by" value={sort} onChange={reset(setSort)}>
            <option value="name">{t("pages.playersList.sortName", "Sort: name")}</option>
            <option value="value">{t("pages.playersList.sortValue", "Sort: market value")}</option>
            <option value="age">{t("pages.playersList.sortAge", "Sort: youngest")}</option>
          </select>
        </div>

        <Card style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("pages.player.kFullName", "Full Name")}</th>
                <th>{t("pages.player.kPosition", "Position")}</th>
                <th>{t("pages.player.kNationality", "Nationality")}</th>
                <th>{t("pages.player.kContract", "Club")}</th>
                <th className="c">{t("pages.playersList.age", "Age")}</th>
                <th className="c">#</th>
                <th className="r">{t("pages.player.kMarketValue", "Market value")}</th>
                <th className="r">{t("pages.playersList.status", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/player/${p.id}`)}>
                  <td style={{ fontWeight: 700 }}>{fullName(p)}{p.isCaptain ? " 🎖" : ""}</td>
                  <td>{p.position || "—"}</td>
                  <td>{p.nationality || "—"}</td>
                  <td>{teamName(p.teamId) || t("pages.playersList.freeAgent", "Free agent")}</td>
                  <td className="c"><span className="mn">{ageFromDob(p.dateOfBirth) ?? "—"}</span></td>
                  <td className="c"><span className="mn">{p.shirtNumber ?? "—"}</span></td>
                  <td className="r"><span className="mn gold">{formatValue(p.marketValue)}</span></td>
                  <td className="r">
                    <Badge variant={p.isActive ? "green" : "dim"}>
                      {p.isActive ? t("pages.playersList.active", "Active") : t("pages.playersList.inactive", "Inactive")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {apiPlayers.isLoading && <div className="dash-empty">{t("pages.playersList.loading", "Loading…")}</div>}
          {!apiPlayers.isLoading && filtered.length === 0 && <div className="dash-empty">{t("pages.playersList.empty", "No players listed yet.")}</div>}
        </Card>

        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 16 }}>
            <button type="button" className="btn-login" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              {t("pages.playersList.prev", "Prev")}
            </button>
            <span style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
              {t("pages.playersList.pageOf", "Page {{page}} of {{total}}", { page: current, total: totalPages })}
            </span>
            <button type="button" className="btn-login" disabled={current >= totalPages} onClick={() => setPage(current + 1)}>
              {t("pages.playersList.next", "Next")}
            </button>
          </div>
        )}
        </>)}

        <PlayersByCountry />
      </div>
    </div>
  );
};

export default PlayersListPage;
