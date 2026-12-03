import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { useLeagueStats } from "../hooks/useClubMatches";
import { useCountryStandings } from "../hooks/useCountryStandings";
import { useLeagueMatches } from "../hooks/useLeagueMatches";
import { leadersOf } from "../data/leagueStats";
import { playerPath } from "../../player/data/playerProfile";
import StatusMessage from "../../../components/molecules/StatusMessage";
import ClubCrest from "./ClubCrest";

const minutesLabel = (n, lang) => `${n.toLocaleString(lang)}'`;

/**
 * Líderes de la liga: goleadores (reales de Wikipedia/ESPN cuando los hay;
 * si no, contados sobre los partidos), asistencias y minutos. Cada tarjeta con
 * su top 5 y "Ver todos" (`/country/:slug/league/:league/{scorers|assists|minutes}`).
 * Cada jugador abre su ficha si está en la plantilla de su club.
 */

/** Fila de un ranking: puesto, jugador (enlazado a su ficha), club y valor. */
export const LeaderRow = ({ row, iso, countrySlug, squadNames, format }) => {
  const linkable = row.club && squadNames?.has(`${row.club}|${row.name}`);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "22px 1fr auto", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
      <span className={`pos ${row.rank === 1 ? "g" : ""}`}>{row.rank}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {linkable ? <Link to={playerPath(countrySlug, row.club, row.name)} style={{ color: "var(--text)" }}>{row.name}</Link> : row.name}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: "var(--text3)" }}>
          <ClubCrest iso={iso} name={row.club ?? row.team ?? "?"} size={12} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.team ?? row.club ?? "—"}</span>
        </div>
      </div>
      <span className="pts" style={{ fontSize: 15 }}>{format ? format(row.value) : row.value}</span>
    </div>
  );
};
LeaderRow.propTypes = { row: PropTypes.object.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, squadNames: PropTypes.instanceOf(Set), format: PropTypes.func };

const LeagueLeaders = ({ iso, league, countrySlug, row = false }) => {
  const { t, i18n } = useTranslation();
  const { players, season, isLoading } = useLeagueStats(iso, league);
  const standings = useCountryStandings(iso).data;
  const espn = useLeagueMatches(iso).data;
  const squadNames = new Set(players.map((p) => `${p.club}|${p.name}`));
  const base = `/country/${countrySlug}/league/${league.id}`;
  const cards = [
    { kind: "scorers", icon: "⚽", title: t("leagueActivity.topScorers", "Top scorers") },
    { kind: "assists", icon: "🅰️", title: t("leaders.topAssists", "Top assists") },
    { kind: "minutes", icon: "⏱", title: t("leaders.mostMinutes", "Most minutes"), format: (n) => minutesLabel(n, i18n.language) },
  ];
  return (
    <div style={row ? { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12, marginBottom: 4 } : undefined}>
      {cards.map((c) => {
        const { rows } = leadersOf({ kind: c.kind, stats: players, standings, espn, leagueId: league.id, season });
        return (
          <Card key={c.kind} style={{ marginBottom: 12 }}>
            <CardHead
              title={`${c.icon} ${c.title}`}
              right={rows.length ? <Link to={`${base}/${c.kind}`} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>{t("leagueActivity.viewAll", "View all")} →</Link> : null}
            />
            <CardBody>
              {isLoading && !rows.length ? <StatusMessage kind="loading" />
                : rows.length === 0 ? <div className="dash-empty">{t("leaders.empty", "No data yet.")}</div>
                  : rows.slice(0, 5).map((r) => <LeaderRow key={`${r.club}-${r.name}`} row={r} iso={iso} countrySlug={countrySlug} squadNames={squadNames} format={c.format} />)}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
};

LeagueLeaders.propTypes = { iso: PropTypes.string.isRequired, league: PropTypes.object.isRequired, countrySlug: PropTypes.string.isRequired, row: PropTypes.bool };

export default LeagueLeaders;
