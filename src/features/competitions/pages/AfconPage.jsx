import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import GroupTable from "../components/GroupTable";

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
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#0a0618 0%,#120830 100%)" }}
      eyebrow={t("comp.afcon.eyebrow")}
      title="🏆 AFCON 2025"
      subtitle={t("comp.afcon.sub")}
      badges={<><Badge variant="green">{t("comp.afcon.b24")}</Badge><Badge variant="gold">{t("comp.afcon.bGroupStage")}</Badge><Badge variant="blue">{t("comp.afcon.bCaf")}</Badge></>}
    />
    <div className="wrap">
      <div className="grid-3">
        {groups.map((g) => <GroupTable key={g.letter} title={`${t("comp.group")} ${g.letter}`} teams={g.teams} />)}
      </div>
    </div>
  </div>
  );
};

export default AfconPage;
