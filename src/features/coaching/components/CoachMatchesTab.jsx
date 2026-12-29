import { formatDayMonthYear } from "../../../lib/dateTime";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import MatchesTable from "../../country/components/MatchesTable";
import ClubCrest from "../../country/components/ClubCrest";
import { completeMatch } from "../../country/data/clubMatches";
import { toPlayer } from "../../country/hooks/useCountrySquads";
import { IconText } from "../../../components/atoms/Icon";

const RES = { W: "fw", D: "fd", L: "fl" };
const DETAIL_STATS = ["possession", "shots", "onTarget", "corners", "fouls", "passPct"];

/** Detalle de un partido para el entrenador: sistemas, incidencias y estadísticas de los dos equipos. */
const CoachMatchDetail = ({ x, clubPath }) => {
  const { t } = useTranslation();
  const { m, us, them } = x;
  const pct = (k) => (k === "possession" || k === "passPct" ? "%" : "");
  const events = [
    ...(m.goals ?? []).map((g) => ({ ...g, icon: "⚽" })),
    ...(m.cards ?? []).map((c) => ({ ...c, icon: c.red ? "🟥" : "🟨" })),
  ].sort((a, b) => parseInt(a.min, 10) - parseInt(b.min, 10));
  return (
    <div className="ps-detail">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 8 }}>
        <div className="cm-tile"><div className="mn">{m.lineups?.[us]?.formation ?? "—"} / {m.lineups?.[them]?.formation ?? "—"}</div><div className="ss-lbl">{t("coach.fm.systems", "Systems (us / them)")}</div></div>
        {DETAIL_STATS.filter((k) => m.stats?.[k]).map((k) => (
          <div key={k} className="cm-tile">
            <div className="mn">{m.stats[k][us === "h" ? 0 : 1]}{pct(k)} – {m.stats[k][us === "h" ? 1 : 0]}{pct(k)}</div>
            <div className="ss-lbl">{t(`match.stat.${k}`, k)}</div>
          </div>
        ))}
      </div>
      {events.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
          {events.map((e, i) => (
            <span key={i} className="badge" style={{ fontSize: "var(--fs-sm)", opacity: e.side === us ? 1 : 0.75 }}>
              <IconText text={e.icon} size={13} /> <span className="mn">{e.min}</span> {e.player ?? "—"} · {e.side === us ? x.club : x.opponent}
            </span>
          ))}
        </div>
      )}
      <div style={{ marginTop: 10, textAlign: "right" }}>
        <Link to={`${clubPath}/match/${m.id}`} style={{ fontSize: 12, color: "var(--blue)" }}>{t("player.seasonRow.matchPage", "Match page")} →</Link>
      </div>
    </div>
  );
};
CoachMatchDetail.propTypes = { x: PropTypes.object.isRequired, clubPath: PropTypes.string.isRequired };

/**
 * Partidos del entrenador: los de su equipo esta temporada en la tabla común
 * (MatchesTable) con sistema, goles a favor y en contra, posesión y disparos;
 * "Más filtros": portería a cero, goles a favor y sistema.
 */
const CoachMatchesTab = ({ club, matches, squads, iso, clubPath }) => {
  const { t } = useTranslation();
  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  const items = matches.filter((m) => m.status === "FT").map((raw) => {
    const m = completeMatch(raw, { h: squadOf(raw.home), a: squadOf(raw.away) });
    const home = m.home.club === club || m.home.team === club;
    const us = home ? "h" : "a", them = home ? "a" : "h";
    const gf = home ? m.home.score : m.away.score, ga = home ? m.away.score : m.home.score;
    const stat = (k) => m.stats?.[k]?.[home ? 0 : 1] ?? null;
    return {
      id: m.id, date: String(m.date), m, home, us, them, club, gf, ga,
      result: gf > ga ? "W" : gf < ga ? "L" : "D",
      opponent: (home ? m.away : m.home).team,
      oppClub: (home ? m.away : m.home).club ?? (home ? m.away : m.home).team,
      formation: m.lineups?.[us]?.formation ?? null,
      possession: stat("possession"), shots: stat("shots"),
    };
  });
  if (!items.length) return <div className="dash-empty">{t("player.fm.noMatch", "No matches with these filters.")}</div>;
  const formations = [...new Set(items.map((x) => x.formation).filter(Boolean))].sort();
  const n = (id, label, aria, k = id, suffix = "") => ({ id, label, aria, className: "c", sort: (x) => x[k] ?? -1, render: (x) => <span className="mn">{x[k] == null ? "—" : `${x[k]}${suffix}`}</span> });
  return (
    <MatchesTable
      title={`🗓 ${t("coach.tabs.matches", "Matches")}`}
      items={items}
      columns={[
        { id: "date", label: t("player.col.date", "Date"), sort: (x) => x.date, render: (x) => <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{formatDayMonthYear(x.m.date)}</span> },
        {
          id: "opponent", label: t("player.col.opponent", "Opponent"), sort: (x) => x.opponent,
          render: (x) => (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              <span style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", width: 18 }}>{x.home ? "vs" : "@"}</span>
              <ClubCrest iso={iso} name={x.oppClub} size={16} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.opponent}</span>
            </span>
          ),
        },
        {
          id: "result", label: t("player.col.result", "Result"), className: "c", sort: (x) => MatchesTable.resultOrder(x.result),
          render: (x) => (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span className={`fp ${RES[x.result]}`}>{t(`pages.countryClub.res.${x.result}`, x.result)}</span>
              <span className="mn" style={{ fontWeight: 800 }}>{x.m.home.score} – {x.m.away.score}</span>
            </span>
          ),
        },
        { id: "formation", label: t("coach.fm.system", "System"), className: "c", sort: (x) => x.formation ?? "", render: (x) => <span className="mn">{x.formation ?? "—"}</span> },
        n("gf", t("coach.fm.gf", "GF"), t("coach.fm.goalsFor", "Goals for")),
        n("ga", t("coach.fm.ga", "GA"), t("coach.fm.goalsAgainst", "Goals against")),
        n("possession", t("match.stat.possession", "Possession"), undefined, "possession", "%"),
        n("shots", t("match.stat.shots", "Shots")),
      ]}
      moreSelects={[
        { key: "cleanSheet", label: t("coach.fm.cleanSheet", "Clean sheet"), options: [["", t("player.fm.any", "Any")], ["yes", t("coach.fm.yes", "Yes")], ["no", t("coach.fm.no", "No")]], test: (x, v) => (v === "yes") === (x.ga === 0) },
        { key: "minGf", label: t("coach.fm.goalsFor", "Goals for"), options: [["", t("player.fm.any", "Any")], ["1", "1+"], ["2", "2+"], ["3", "3+"]], test: (x, v) => x.gf >= Number(v) },
        ...(formations.length ? [{ key: "formation", label: t("coach.fm.system", "System"), options: [["", t("player.fm.any", "Any")], ...formations.map((f) => [f, f])], test: (x, v) => x.formation === v }] : []),
      ]}
      renderDetail={(x) => <CoachMatchDetail x={x} clubPath={clubPath} />}
      videoTo={(x) => `${clubPath}/match/${x.m.id}`}
    />
  );
};
CoachMatchesTab.propTypes = { club: PropTypes.string.isRequired, matches: PropTypes.array.isRequired, squads: PropTypes.object, iso: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired };

export default CoachMatchesTab;
