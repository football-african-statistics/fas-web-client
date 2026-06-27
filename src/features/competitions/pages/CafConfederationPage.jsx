import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";

const draw = [
  { a: "🇩🇿 USM Alger (ALG)", b: "🇳🇬 Rivers United (NGA)", tag: "SF 1" },
  { a: "🇸🇳 Casa Sports (SEN)", b: "🇨🇮 ASEC Mimosas (CIV)", tag: "SF 2" },
];

const CafConfederationPage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#060a16 0%,#0a1020 100%)" }}
      eyebrow={t("comp.cafConf.eyebrow")}
      title="🌐 CAF Confederation Cup 2024/25"
      subtitle={t("comp.cafConf.sub")}
      badges={<><Badge variant="blue">{t("comp.cafConf.bSf")}</Badge><Badge variant="green">{t("comp.cafConf.b4")}</Badge></>}
    />
    <div className="wrap">
      <Card style={{ maxWidth: 560 }}>
        <CardHead title={t("comp.cafConf.drawTitle")} />
        <CardBody>
          {draw.map((d, i) => (
            <div key={i} style={{ padding: "12px 0", borderBottom: i < draw.length - 1 ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{d.a}</div>
                <div style={{ fontSize: 10, color: "var(--text3)" }}>vs</div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{d.b}</div>
              </div>
              <Badge variant="blue">{d.tag}</Badge>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  </div>
  );
};

export default CafConfederationPage;
