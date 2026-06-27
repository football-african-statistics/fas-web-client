import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import GroupTable from "../components/GroupTable";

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
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#0a0010 0%,#060008 100%)" }}
      eyebrow={t("comp.wcq.eyebrow")}
      title="🌏 FIFA World Cup 2026 — CAF Qualifiers"
      subtitle={t("comp.wcq.sub")}
    />
    <div className="wrap">
      <div className="grid-3">
        {groups.map((g) => <GroupTable key={g.letter} title={`${t("comp.group")} ${g.letter}`} teams={g.teams} />)}
      </div>
    </div>
  </div>
  );
};

export default WorldCupQualifiersPage;
