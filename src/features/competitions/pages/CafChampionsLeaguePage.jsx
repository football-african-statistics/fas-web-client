import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";

const draw = [
  { a: "🇪🇬 Al Ahly (EGY)", b: "🇲🇦 Wydad (MAR)", tag: "QF 1" },
  { a: "🇹🇳 Espérance (TUN)", b: "🇳🇬 Enyimba (NGA)", tag: "QF 2" },
  { a: "🇲🇦 Raja Casablanca (MAR)", b: "🇨🇲 Coton Sport (CMR)", tag: "QF 3" },
  { a: "🇿🇦 Mamelodi Sundowns (RSA)", b: "🇸🇳 Teungueth FC (SEN)", tag: "QF 4" },
];

const CafChampionsLeaguePage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#0a0a02 0%,#141400 100%)" }}
      eyebrow={t("comp.cafCl.eyebrow")}
      title="⭐ CAF Champions League 2024/25"
      subtitle={t("comp.cafCl.sub")}
      badges={<><Badge variant="gold">{t("comp.cafCl.bQf")}</Badge><Badge variant="green">{t("comp.cafCl.b8")}</Badge><Badge variant="blue">{t("comp.cafCl.bCaf")}</Badge></>}
    />
    <div className="wrap">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <CardHead title={t("comp.cafCl.drawTitle")} />
          <CardBody>
            {draw.map((d, i) => (
              <div key={i} style={{ padding: "12px 0", borderBottom: i < draw.length - 1 ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{d.a}</div>
                  <div style={{ fontSize: 10, color: "var(--text3)" }}>vs</div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{d.b}</div>
                </div>
                <Badge variant="gold">{d.tag}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHead title={t("comp.cafCl.winnersTitle")} />
          <CardBody>
            <InfoList rows={[
              { k: "2023/24", v: "Al Ahly 🇪🇬 (14th title)" },
              { k: "2022/23", v: "Wydad AC 🇲🇦" },
              { k: "2021/22", v: "Wydad AC 🇲🇦" },
              { k: "2020/21", v: "Al Ahly 🇪🇬" },
              { k: t("comp.cafCl.kMostTitles"), v: "Al Ahly 🇪🇬 — 14 titles", vClassName: "green" },
            ]} />
          </CardBody>
        </Card>
      </div>
    </div>
  </div>
  );
};

export default CafChampionsLeaguePage;
