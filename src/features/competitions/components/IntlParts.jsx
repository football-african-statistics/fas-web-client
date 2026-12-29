import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead } from "../../../components/atoms/Card";
import ClubCrest from "../../country/components/ClubCrest";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { teamKey, teamName, teamLabel, teamPath, isPlayed } from "../data/international";
import { refereePath, displayName } from "../../directories/data/refereeProfile";
import Icon from "../../../components/atoms/Icon";

/** Escudo del equipo: el de la selección, el de nuestro club o, sin escudo, el de su federación o la CAF. */
export const TeamCrest = ({ team, gender = "men", size = 18 }) => (team.iso
  ? <NationalCrest iso={team.iso} gender={gender} size={size} title={team.name} />
  : <ClubCrest iso={team.clubIso ?? team.country ?? null} name={teamName(team)} size={size} />);
TeamCrest.propTypes = { team: PropTypes.object.isRequired, gender: PropTypes.string, size: PropTypes.number };

/** Escudo y nombre, enlazado a su ficha en FAS cuando la tiene. */
export const TeamLink = ({ team, gender = "men", size = 18, strong = false, reverse = false }) => {
  const { i18n } = useTranslation();
  const to = teamPath(team, gender);
  const style = { display: "inline-flex", alignItems: "center", gap: 6, flexDirection: reverse ? "row-reverse" : "row", color: "inherit", fontWeight: strong ? 800 : 600, minWidth: 0 };
  const body = <><TeamCrest team={team} gender={gender} size={size} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{teamLabel(team, i18n.language)}</span></>;
  return to ? <Link to={to} style={style}>{body}</Link> : <span style={style}>{body}</span>;
};
TeamLink.propTypes = { team: PropTypes.object.isRequired, gender: PropTypes.string, size: PropTypes.number, strong: PropTypes.bool, reverse: PropTypes.bool };

/** Clasificación de un grupo con escudos y enlaces; `highlight`: clave del equipo a resaltar. */
export const GroupCard = ({ group, gender, highlight, qualify = 2 }) => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHead title={group.name.replace(/^Group/, t("comp.group", "Group"))} />
      <table>
        <thead>
          <tr>
            <th className="c">#</th><th>{t("comp.thTeam", "Team")}</th>
            <th className="c" title={t("intlComp.th.pldTitle", "Played")}>{t("intlComp.th.pld", "P")}</th>
            <th className="c">{t("intlComp.th.w", "W")}</th><th className="c">{t("intlComp.th.d", "D")}</th><th className="c">{t("intlComp.th.l", "L")}</th>
            <th className="c" title={t("intlComp.th.gdTitle", "Goal difference")}>{t("intlComp.th.gd", "GD")}</th>
            <th className="c">{t("intlComp.th.pts", "Pts")}</th>
          </tr>
        </thead>
        <tbody>
          {group.rows.map((r, i) => (
            <tr key={teamKey(r)} style={teamKey(r) === highlight ? { background: "var(--green-dim)" } : undefined}>
              <td className="c mn" style={{ color: i < qualify ? "var(--green)" : "var(--text3)", fontWeight: 800 }}>{r.rank ?? i + 1}</td>
              <td style={{ maxWidth: 190 }}><TeamLink team={r} gender={gender} /></td>
              <td className="c mn">{r.pld}</td><td className="c mn">{r.w}</td><td className="c mn">{r.d}</td><td className="c mn">{r.l}</td>
              <td className="c mn">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
              <td className="c mn" style={{ fontWeight: 900 }}>{r.pts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
};
GroupCard.propTypes = { group: PropTypes.object.isRequired, gender: PropTypes.string, highlight: PropTypes.string, qualify: PropTypes.number };

const STATUS_KEY = { PST: "postponed", CANC: "cancelled", LIVE: "live" };

/** Estadio y árbitro del partido (el árbitro enlaza a su ficha si está en la lista FIFA). */
export const MatchMeta = ({ match: m }) => {
  const { t } = useTranslation();
  const ref = m.referee;
  return (
    <>
      {m.venue}
      {ref && (
        <span title={t("referees.referee", "Referee")}>
          {m.venue ? " · " : ""}<Icon name="🟨" size={12} /> {ref.iso ? <Link to={refereePath(ref.iso, ref.name)} style={{ color: "inherit", textDecoration: "underline" }}>{displayName(ref.name)}</Link> : ref.name}
        </span>
      )}
    </>
  );
};
MatchMeta.propTypes = { match: PropTypes.object.isRequired };

/** Fila de un partido: fecha, local, marcador (penaltis) y visitante. */
export const MatchRow = ({ match: m, gender, meta }) => {
  const { t, i18n } = useTranslation();
  const done = isPlayed(m);
  const score = done
    ? `${m.home.score} - ${m.away.score}`
    : STATUS_KEY[m.status] ? t(`intlComp.status.${STATUS_KEY[m.status]}`) : new Date(m.date).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const win = (s) => done && (m.home.score !== m.away.score ? s.score > (s === m.home ? m.away.score : m.home.score) : s.pens != null && s.pens > (s === m.home ? m.away.pens : m.home.pens));
  return (
    <div className="intl-match">
      <div className="im-date">{formatDayMonthYear(m.date)}{meta ? <div className="im-meta">{meta}</div> : null}</div>
      <div className="im-home" style={{ color: done && !win(m.home) && win(m.away) ? "var(--text2)" : "var(--text)" }}><TeamLink team={m.home} gender={gender} reverse strong={win(m.home)} /></div>
      <div className={`im-score${done ? "" : " pending"}`}>
        {score}
        {m.home.pens != null && m.away.pens != null && <div className="im-pens">({m.home.pens} - {m.away.pens} {t("intlComp.pens", "pen.")})</div>}
      </div>
      <div className="im-away" style={{ color: done && !win(m.away) && win(m.home) ? "var(--text2)" : "var(--text)" }}><TeamLink team={m.away} gender={gender} strong={win(m.away)} /></div>
    </div>
  );
};
MatchRow.propTypes = { match: PropTypes.object.isRequired, gender: PropTypes.string, meta: PropTypes.node };

/** Cruce a eliminatoria: los dos equipos con el global (y penaltis); el ganador en negrita. */
export const TieCard = ({ tie, gender }) => {
  const { t } = useTranslation();
  const side = (team, goals, pens) => (
    <div className="tie-side" style={{ color: tie.winner && tie.winner !== team ? "var(--text2)" : "var(--text)" }}>
      <TeamLink team={team} gender={gender} strong={tie.winner === team} />
      <span className="mn" style={{ fontWeight: 900 }}>{goals ?? "–"}{pens != null ? <span className="im-pens"> ({pens})</span> : null}</span>
    </div>
  );
  return (
    <div className="tie-card" title={tie.legs.length > 1 ? t("intlComp.aggregate", "Aggregate") : undefined}>
      {side(tie.a, tie.ga, tie.pa)}
      {side(tie.b, tie.gb, tie.pb)}
      {tie.legs.length > 1 && <div className="im-meta">{tie.legs.map((l) => (isPlayed(l) ? `${l.home.score}-${l.away.score}` : "–")).join(" · ")} · {t("intlComp.aggregate", "Aggregate")}</div>}
    </div>
  );
};
TieCard.propTypes = { tie: PropTypes.object.isRequired, gender: PropTypes.string };
