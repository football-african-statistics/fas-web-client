import PropTypes from "prop-types";
import NameTail from "../../../components/atoms/NameTail";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NationalCrest from "./NationalCrest";
import { GENDERS, teamOf, competitionOf, titlesOf, AFCON_RE, WORLD_CUP_RE } from "../data/teams";
import { IconText } from "../../../components/atoms/Icon";


const Stat = ({ label, children }) => (
  <div className="ch-stat">
    <div className="ch-lbl">{label}</div>
    {children}
  </div>
);
Stat.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * Cabecera de la ficha de una selección (mismo estilo que la del club):
 * escudo, país, apodo y selector masculina / femenina; ranking FIFA actual,
 * mejor y peor, participaciones en la Copa Africana y el Mundial y
 * convocados; y su palmarés continental a la derecha.
 */
const NationalTeamHeader = ({ iso, country, gender, team, squadSize, star }) => {
  const { t } = useTranslation();
  const r = team.ranking;
  const afcon = competitionOf(team, AFCON_RE);
  const wc = competitionOf(team, WORLD_CUP_RE);
  const titles = titlesOf(afcon?.best);
  return (
    <div className="club-hero ch-hero">
      <div className="ch-inner">
        <div className="ch-id">
          <NationalCrest iso={iso} gender={gender} size={76} title={team.association ?? country.name} />
          <div className="ch-name"><NameTail name={country.name}>{star}</NameTail></div>
          {team.nickname && <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{team.nickname}</div>}
          <div role="tablist" style={{ display: "flex", gap: 4, marginTop: 4 }}>
            {GENDERS.map((g) => (
              <Link
                key={g}
                role="tab"
                aria-selected={gender === g}
                to={`/national-teams/${iso}${g === "women" ? "?gender=women" : ""}`}
                className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`}
                style={{ textDecoration: "none", fontSize: "var(--fs-xs)", padding: "4px 8px" }}
              >
                {t(`nationalTeams.gender.${g}`)}{!teamOf(iso, g) ? ` · ${t("pages.country.pending")}` : ""}
              </Link>
            ))}
          </div>
        </div>

        <div className="ch-stats">
          <Stat label={t("nationalTeams.rankCurrent", "FIFA ranking")}><div className="ch-big" style={{ color: "var(--green)" }}>{r.current ? `#${r.current.value}` : "—"}</div></Stat>
          <Stat label={t("nationalTeams.rankHighest", "Highest")}>
            <div className="ch-big" style={{ color: "var(--gold)" }}>{r.highest ? `#${r.highest.value}` : "—"}</div>
            {r.highest?.date && <div className="ch-split">{r.highest.date}</div>}
          </Stat>
          <Stat label={t("nationalTeams.rankLowest", "Lowest")}>
            <div className="ch-big" style={{ color: "var(--red)" }}>{r.lowest ? `#${r.lowest.value}` : "—"}</div>
            {r.lowest?.date && <div className="ch-split">{r.lowest.date}</div>}
          </Stat>
          <Stat label={t("nationalTeams.afcon", "Africa Cup of Nations")}>
            <div className="ch-big">{afcon?.appearances?.count ?? 0}</div>
            <div className="ch-split">{afcon?.appearances?.first ? t("nationalTeams.since", { year: afcon.appearances.first, defaultValue: "since {{year}}" }) : t("nationalTeams.hero.appearances", "appearances")}</div>
          </Stat>
          <Stat label={t("nationalTeams.worldCup", "World Cup")}>
            <div className="ch-big">{wc?.appearances?.count ?? 0}</div>
            <div className="ch-split">{wc?.best ?? t("nationalTeams.hero.appearances", "appearances")}</div>
          </Stat>
          <Stat label={t("nationalTeams.squadSize", "Players called up")}><div className="ch-big">{squadSize || "—"}</div></Stat>
        </div>

        <div className="ch-pitch">
          <div className="ch-lbl">{t("nationalTeams.hero.continentalTitles", "Continental titles")}</div>
          <div className="ch-formation" style={{ fontSize: 34, lineHeight: 1.1 }}>{titles}</div>
          <div style={{ fontSize: 22, letterSpacing: 2, minHeight: 28 }}>{titles ? <IconText text={"🏆".repeat(Math.min(titles, 8))} size={20} /> : "—"}</div>
          <div className="ch-split" style={{ marginTop: 4, textAlign: "center" }}>{afcon?.best ?? t("nationalTeams.hero.noTitles", "No titles yet")}</div>
        </div>
      </div>
    </div>
  );
};

NationalTeamHeader.propTypes = {
  iso: PropTypes.string.isRequired,
  country: PropTypes.object.isRequired,
  gender: PropTypes.oneOf(["men", "women"]).isRequired,
  team: PropTypes.object.isRequired,
  squadSize: PropTypes.number,
  star: PropTypes.node,
};

export default NationalTeamHeader;
