import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";

const InternationalCompetitionsPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const tabs = [
    { icon: "🏆", name: "AFCON 2025", sub: t("comp.intl.tabAfconSub"), to: "/international/afcon", active: true },
    { icon: "⭐", name: "CAF Champions League", sub: t("comp.intl.tabCafClSub"), to: "/international/caf-cl" },
    { icon: "🌐", name: "CAF Confederation Cup", sub: t("comp.intl.tabCafConfSub"), to: "/international/caf-conf" },
    { icon: "🎖", name: "CHAN", sub: t("comp.intl.tabChanSub"), to: "/international/chan" },
    { icon: "🌏", name: t("comp.intl.tabWcqName"), sub: t("comp.intl.tabWcqSub"), to: "/international/wc-qualifiers" },
  ];
  return (
    <div>
      <div className="comp-hero">
        <div className="page-inner">
          <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 6 }}>🌍 CAF · FIFA</div>
          <div style={{ fontFamily: "var(--head)", fontSize: 36, fontWeight: 900 }}>{t("comp.intl.title")}</div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t("comp.intl.sub")}</div>
          <div className="comp-tabs">
            {tabs.map((t) => (
              <div key={t.name} className={`comp-tab-card ${t.active ? "active" : ""}`} onClick={() => navigate(t.to)}>
                <div className="ctc-icon">{t.icon}</div>
                <div className="ctc-name">{t.name}</div>
                <div className="ctc-sub">{t.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="grid-3">
          <Card style={{ cursor: "pointer" }} onClick={() => navigate("/international/afcon")}>
            <CardHead title="🏆 AFCON 2025" right={<Badge variant="green">{t("comp.intl.afconBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.intl.afconDesc")}</div>
              <InfoList rows={[{ k: t("comp.intl.kHost"), v: "Morocco 🇲🇦" }, { k: t("comp.intl.kTeams"), v: t("comp.intl.vTeams24") }, { k: t("comp.intl.kDefending"), v: "Senegal 🇸🇳" }, { k: t("comp.intl.kFormat"), v: t("comp.intl.vFormat") }]} />
            </CardBody>
          </Card>
          <Card style={{ cursor: "pointer" }} onClick={() => navigate("/international/chan")}>
            <CardHead title="🎖 CHAN 2024" right={<Badge variant="gold">{t("comp.intl.chanBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.intl.chanDesc")}</div>
              <InfoList rows={[{ k: t("comp.intl.kWinner"), v: "Morocco 🇲🇦", vClassName: "green" }, { k: t("comp.intl.kRunnerUp"), v: "Congo DR 🇨🇩" }, { k: t("comp.intl.kTopScorer"), v: "Ayoub El Kaabi (7)" }]} />
            </CardBody>
          </Card>
          <Card style={{ cursor: "pointer" }} onClick={() => navigate("/international/wc-qualifiers")}>
            <CardHead title="🌏 FIFA WC 2026 Qualifiers" right={<Badge variant="green">{t("comp.intl.wcqBadge")}</Badge>} />
            <CardBody>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{t("comp.intl.wcqDesc")}</div>
              <InfoList rows={[{ k: t("comp.intl.kStage"), v: t("comp.intl.vStage") }, { k: t("comp.intl.kGroups"), v: t("comp.intl.vGroups") }, { k: t("comp.intl.kQualified"), v: "0 / 9" }]} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InternationalCompetitionsPage;
