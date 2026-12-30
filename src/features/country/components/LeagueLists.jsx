import { formatDayMonthYear } from "../../../lib/dateTime";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Badge from "../../../components/atoms/Badge";
import VideoLink from "../../../components/atoms/VideoLink";
import { clubSlug } from "../data/countryLeagues";
import ClubCrest from "./ClubCrest";
import Icon, { IconText } from "../../../components/atoms/Icon";

const teamShape = PropTypes.shape({ team: PropTypes.string.isRequired, club: PropTypes.string, score: PropTypes.number });
const matchShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  date: PropTypes.string.isRequired,
  status: PropTypes.string.isRequired,
  venue: PropTypes.string,
  city: PropTypes.string,
  home: teamShape.isRequired,
  away: teamShape.isRequired,
  goals: PropTypes.array,
  cards: PropTypes.array,
});

/** Nombre del equipo con escudo; enlaza a la ficha del club si está en la liga. */
const TeamName = ({ t: team, iso, countrySlug, align = "left", bold }) => {
  const name = team.club ?? team.team;
  const inner = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexDirection: align === "right" ? "row-reverse" : "row", fontWeight: bold ? 800 : 600, fontSize: 12, minWidth: 0 }}>
      <ClubCrest iso={iso} name={name} size={18} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{team.team}</span>
    </span>
  );
  return team.club
    ? <Link to={`/country/${countrySlug}/club/${clubSlug(team.club)}`} style={{ color: "var(--text)", textDecoration: "none", minWidth: 0 }}>{inner}</Link>
    : inner;
};
TeamName.propTypes = { t: teamShape.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, align: PropTypes.string, bold: PropTypes.bool };

const fmtDate = (iso) => formatDayMonthYear(iso);
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtTime = (iso, lang) => new Date(iso).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });

/**
 * Fila de partido: local · marcador u hora · visitante (+ goles y tarjetas si
 * `details`). Con `summaryTo(m)`, enlace al resumen del partido.
 */
export const MatchRow = ({ m, iso, countrySlug, details = false, showDate = true, summaryTo }) => {
  const { t, i18n } = useTranslation();
  const played = m.status === "FT" || m.status === "LIVE";
  const hWin = played && m.home.score > m.away.score;
  const aWin = played && m.away.score > m.home.score;
  const events = (side) => [
    ...(m.goals ?? []).filter((g) => g.side === side).map((g) => `⚽ ${g.player ?? "?"} ${g.min ?? ""}${g.pen ? ` (${t("leagueActivity.pen", "pen.")})` : ""}${g.og ? ` (${t("leagueActivity.og", "o.g.")})` : ""}`),
    ...(m.cards ?? []).filter((c) => c.side === side && c.red).map((c) => `🟥 ${c.player ?? "?"} ${c.min ?? ""}`),
  ];
  const cols = (showDate ? "64px 1fr auto 1fr" : "1fr auto 1fr") + (summaryTo ? " auto" : "");
  return (
    <div style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, alignItems: "center", gap: 8 }}>
        {showDate && (
          <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", lineHeight: 1.3 }}>
            <div>{fmtDate(m.date)}</div>
            {!played && m.status !== "PST" && <div className="mn">{fmtTime(m.date, i18n.language)}</div>}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", minWidth: 0 }}><TeamName t={m.home} iso={iso} countrySlug={countrySlug} align="right" bold={hWin} /></div>
        <div style={{ textAlign: "center", minWidth: 54 }}>
          {played
            ? <span className="mn" style={{ fontWeight: 800, fontSize: 13, padding: "2px 8px", borderRadius: 4, background: "var(--bg3)" }}>{m.home.score} – {m.away.score}</span>
            : m.status === "PST"
              ? <Badge variant="red">{t("leagueActivity.postponed", "Postponed")}</Badge>
              : <span className="mn" style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{showDate ? "vs" : fmtTime(m.date, i18n.language)}</span>}
        </div>
        <div style={{ minWidth: 0 }}><TeamName t={m.away} iso={iso} countrySlug={countrySlug} bold={aWin} /></div>
        {summaryTo && played && summaryTo(m) && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Link to={summaryTo(m)} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", whiteSpace: "nowrap" }}>{t("leagueActivity.summary", "Summary")} →</Link>
            <VideoLink to={summaryTo(m)} />
          </span>
        )}
        {summaryTo && !(played && summaryTo(m)) && <span />}
      </div>
      {details && (events("h").length > 0 || events("a").length > 0 || m.venue) && (
        <div style={{ display: "grid", gridTemplateColumns: cols, gap: 8, marginTop: 4, fontSize: "var(--fs-xs)", color: "var(--text3)" }}>
          {showDate && <span />}
          <div style={{ textAlign: "right" }}>{events("h").map((e) => <div key={e}><IconText text={e} size={12} /></div>)}</div>
          <div style={{ minWidth: 54 }} />
          <div>{events("a").map((e) => <div key={e}><IconText text={e} size={12} /></div>)}</div>
          {summaryTo && <span />}
          {m.venue && <div style={{ gridColumn: "1 / -1", textAlign: "center" }}><Icon name="🏟" size={13} /> {[m.venue, m.city].filter(Boolean).join(", ")}</div>}
        </div>
      )}
    </div>
  );
};
MatchRow.propTypes = { m: matchShape.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, details: PropTypes.bool, showDate: PropTypes.bool, summaryTo: PropTypes.func };

/** Partidos agrupados por día (cabecera con la fecha completa). */
export const MatchesByDay = ({ matches, iso, countrySlug, summaryTo }) => {
  const days = [];
  for (const m of matches) {
    const key = m.date.slice(0, 10);
    if (days.at(-1)?.key !== key) days.push({ key, list: [] });
    days.at(-1).list.push(m);
  }
  return days.map((d) => (
    <div key={d.key} style={{ marginBottom: 14 }}>
      <div className="squad-pos-lbl">{capitalize(fmtDate(d.list[0].date))}</div>
      {d.list.map((m) => <MatchRow key={m.id} m={m} iso={iso} countrySlug={countrySlug} details showDate={false} summaryTo={summaryTo} />)}
    </div>
  ));
};
MatchesByDay.propTypes = { matches: PropTypes.arrayOf(matchShape).isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, summaryTo: PropTypes.func };

/** Tabla de goleadores: puesto, jugador (nacionalidad), club con escudo y goles. */
export const ScorersTable = ({ rows, iso, countrySlug, compact = false }) => {
  const { t } = useTranslation();
  const withPens = rows.some((r) => r.pens);
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th style={{ width: 30 }}>#</th>
            <th>{t("leagueActivity.player", "Player")}</th>
            <th>{t("standings.club", "Club")}</th>
            {withPens && !compact && <th className="c" title={t("leagueActivity.pensTitle", "Penalty goals")}>{t("leagueActivity.pens", "Pens")}</th>}
            <th className="r">{t("leagueActivity.goals", "Goals")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.player}-${r.team}`}>
              <td><span className={`pos ${r.rank === 1 ? "g" : ""}`}>{r.rank}</span></td>
              <td>
                <div style={{ fontWeight: 700, fontSize: 12 }}>{r.player}</div>
                {r.nat && !compact && <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{r.nat}</div>}
              </td>
              <td style={{ whiteSpace: "nowrap" }}>
                {r.team ? <TeamName t={{ team: r.team, club: r.club ?? undefined }} iso={iso} countrySlug={countrySlug} /> : "—"}
              </td>
              {withPens && !compact && <td className="c mn">{r.pens ?? 0}</td>}
              <td className="r"><span className="pts">{r.goals}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
ScorersTable.propTypes = {
  rows: PropTypes.arrayOf(PropTypes.shape({ rank: PropTypes.number, player: PropTypes.string.isRequired, nat: PropTypes.string, team: PropTypes.string, club: PropTypes.string, goals: PropTypes.number.isRequired, pens: PropTypes.number })).isRequired,
  iso: PropTypes.string.isRequired,
  countrySlug: PropTypes.string.isRequired,
  compact: PropTypes.bool,
};
