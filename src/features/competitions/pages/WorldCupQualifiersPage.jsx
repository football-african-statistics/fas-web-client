import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import GroupTable from "../components/GroupTable";
import CompetitionStages from "../components/CompetitionStages";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Contenido de demostración mientras la competición no esté cargada en la API. */
const groups = [
  { letter: "A", teams: [
    { name: "🇪🇬 Egypt", p: 4, pts: 10, hl: true }, { name: "🇬🇦 Gabon", p: 4, pts: 7 },
    { name: "🇩🇿 Algeria", p: 4, pts: 5 }, { name: "🇧🇮 Burundi", p: 4, pts: 1 },
  ] },
  { letter: "B", teams: [
    { name: "🇳🇬 Nigeria", p: 4, pts: 10, hl: true }, { name: "🇿🇦 South Africa", p: 4, pts: 8 },
    { name: "🇧🇫 Burkina Faso", p: 4, pts: 4 }, { name: "🇧🇯 Benin", p: 4, pts: 0 },
  ] },
  { letter: "C", teams: [
    { name: "🇸🇳 Senegal", p: 4, pts: 12, hl: true }, { name: "🇨🇲 Cameroon", p: 4, pts: 7 },
    { name: "🇲🇿 Mozambique", p: 4, pts: 3 }, { name: "🇲🇷 Mauritania", p: 4, pts: 1 },
  ] },
];

const WorldCupQualifiersPage = () => {
  const { t } = useTranslation();
  // API-first: eliminatorias CAF de la API con sus fases; fallback a los grupos mock.
  const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.WCQ);
  const usingApi = Boolean(competition) && stages.length > 0;
  return (
  <div>
    <PageHero
      style={{ background: "var(--bg2)" }}
      eyebrow={t("comp.wcq.eyebrow")}
      title={`🌏 ${usingApi ? competition.name : "FIFA World Cup 2026 — CAF Qualifiers"}`}
      subtitle={t("comp.wcq.sub")}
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

export default WorldCupQualifiersPage;
