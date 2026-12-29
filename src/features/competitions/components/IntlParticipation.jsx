import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import { GroupCard, MatchRow } from "./IntlParts";
import { outcomeFor, roundKey } from "../data/international";
import Icon from "../../../components/atoms/Icon";

const OUTCOME = { W: "var(--green)", D: "var(--text3)", L: "var(--red)" };

/**
 * Participación de una selección o un club en las competiciones
 * internacionales (participationOf): por competición y edición, la ronda a la
 * que llegó, su balance, su grupo y sus partidos, con enlace a la competición.
 */
const IntlParticipation = ({ entries, teamKey }) => {
  const { t } = useTranslation();
  if (!entries.length) return <div className="dash-empty">{t("intlComp.noParticipation", "No matches in the African international competitions we follow.")}</div>;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {entries.map(({ comp, edition, group, matches, reached }) => {
        const tally = { W: 0, D: 0, L: 0 };
        for (const m of matches) { const o = outcomeFor(m, teamKey); if (o) tally[o]++; }
        const to = `/international/${comp.code}${edition === comp.editions[0] ? "" : `?ed=${edition.season}`}`;
        return (
          <Card key={`${comp.code}-${edition.season}`}>
            <CardHead
              title={<Link to={to} style={{ color: "inherit", display: "inline-flex", alignItems: "center", gap: 8 }}><EntityLogo src={comp.logo} name={comp.short} size={22} />{comp.short} {edition.label}</Link>}
              right={<span className={`badge ${reached === "champion" ? "bg" : "bdim"}`}>{reached === "champion" ? <><Icon name="🏆" size={13} /> {t("intlComp.champion", "Champion")}</> : t(`intlComp.rounds.${reached}`, reached ?? "")}</span>}
            />
            <CardBody>
              <div style={{ display: "flex", gap: 14, fontSize: 12, marginBottom: 10, flexWrap: "wrap" }}>
                {["W", "D", "L"].map((k) => <span key={k}><b className="mn" style={{ color: OUTCOME[k] }}>{tally[k]}</b> {t(`intlComp.outcome.${k}`)}</span>)}
                <Link to={to} style={{ marginLeft: "auto", color: "var(--blue)" }}>{t("intlComp.viewCompetition", "View competition")} →</Link>
              </div>
              <div className={`intl-part${group ? " with-group" : ""}`}>
                <div style={{ minWidth: 0 }}>{matches.map((m) => <MatchRow key={m.id} match={m} gender={comp.gender} meta={t(`intlComp.rounds.${roundKey(m.round)}`, m.round ?? "")} />)}</div>
                {group && <GroupCard group={group} gender={comp.gender} highlight={teamKey} qualify={comp.code === "wc-qualifiers" ? 1 : 2} />}
              </div>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
};

IntlParticipation.propTypes = { entries: PropTypes.array.isRequired, teamKey: PropTypes.string.isRequired };

export default IntlParticipation;
