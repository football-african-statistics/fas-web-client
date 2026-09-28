import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import GroupTable from "../components/GroupTable";
import CompetitionStages from "../components/CompetitionStages";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Contenido de demostración mientras la competición no esté cargada en la API. */
const groups = [
  { letter: "A", teams: [
    { name: "🇲🇦 Morocco", p: 3, pts: 7 }, { name: "🇨🇬 Congo", p: 3, pts: 5 },
    { name: "🇿🇦 South Africa", p: 3, pts: 3 }, { name: "🇹🇿 Tanzania", p: 3, pts: 0 },
  ] },
  { letter: "B", teams: [
    { name: "🇳🇬 Nigeria", p: 3, pts: 7 }, { name: "🇨🇮 Ivory Coast", p: 3, pts: 5 },
    { name: "🇬🇭 Ghana", p: 3, pts: 2 }, { name: "🇸🇱 Sierra Leone", p: 3, pts: 1 },
  ] },
  { letter: "C", teams: [
    { name: "🇸🇳 Senegal", p: 3, pts: 9 }, { name: "🇨🇲 Cameroon", p: 3, pts: 4 },
    { name: "🇬🇦 Gabon", p: 3, pts: 3 }, { name: "🇹🇬 Togo", p: 3, pts: 0 },
  ] },
];

const AfconPage = () => {
  const { t } = useTranslation();
  // API-first: edición AFCON de la API con sus fases; fallback a los grupos mock.
  const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.AFCON);
  const usingApi = Boolean(competition) && stages.length > 0;
  return (
  <div>
    <PageHero
      style={{ background: "var(--bg2)" }}
      eyebrow={t("comp.afcon.eyebrow")}
      title={`🏆 ${usingApi ? competition.name : "AFCON 2025"}`}
      subtitle={t("comp.afcon.sub")}
      badges={usingApi ? undefined : <><Badge variant="green">{t("comp.afcon.b24")}</Badge><Badge variant="gold">{t("comp.afcon.bGroupStage")}</Badge><Badge variant="blue">{t("comp.afcon.bCaf")}</Badge></>}
    />
    <div className="wrap">
      {usingApi ? (
        <CompetitionStages stages={stages} />
      ) : (
        <div className="grid-3">
          {groups.map((g) => <GroupTable key={g.letter} title={`${t("comp.group")} ${g.letter}`} teams={g.teams} />)}
        </div>
      )}
    </div>
  </div>
  );
};

export default AfconPage;
