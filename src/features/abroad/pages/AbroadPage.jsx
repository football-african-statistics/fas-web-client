import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import { hubContinents } from "../data/abroadData";

const topNations = [
  ["🇳🇬 Nigeria", "486 players"], ["🇬🇭 Ghana", "312 players"], ["🇨🇲 Cameroon", "298 players"],
  ["🇨🇮 Ivory Coast", "256 players"], ["🇸🇳 Senegal", "241 players"], ["🇲🇦 Morocco", "218 players"],
  ["🇪🇬 Egypt", "196 players"],
];
const topLeagues = [
  ["🇫🇷 Ligue 1", "124 players"], ["🏴 Premier League", "98 players"], ["🇧🇪 Belgian Pro League", "87 players"],
  ["🇵🇹 Primeira Liga", "76 players"], ["🇹🇷 Süper Lig", "64 players"], ["🇸🇦 Saudi Pro League", "58 players"],
];

const AbroadPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#060a18 0%,#0a1024 100%)" }}
        eyebrow={t("p5.ab.eyebrow")}
        title="🌍 African Players Abroad"
        subtitle={t("p5.ab.sub")}
        badges={<><Badge variant="green">{t("p5.ab.bPlayers")}</Badge><Badge variant="gold">{t("p5.ab.bNations")}</Badge><Badge variant="blue">{t("p5.ab.bContinents")}</Badge></>}
      >
        <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
          {hubContinents.map((c) => (
            <div key={c.slug} className={`comp-tab-card ${c.active ? "active" : ""}`} style={{ flex: "0 0 auto", padding: "12px 16px" }} onClick={() => navigate(`/abroad/${c.slug}`)}>
              <div className="ctc-icon">{c.icon}</div>
              <div className="ctc-name">{c.name}</div>
              <div className="ctc-sub">{c.sub}</div>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Card>
            <CardHead title={t("p5.ab.topNations")} />
            <CardBody>
              <InfoList rows={topNations.map(([k, v]) => ({ k, v, vClassName: "green", vStyle: { fontFamily: "var(--mono)" } }))} />
            </CardBody>
          </Card>
          <Card>
            <CardHead title={t("p5.ab.topLeagues")} />
            <CardBody>
              <InfoList rows={topLeagues.map(([k, v]) => ({ k, v, vClassName: "green", vStyle: { fontFamily: "var(--mono)" } }))} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AbroadPage;
