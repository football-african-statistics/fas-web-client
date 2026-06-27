import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";

const ChanPage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#0a0616 0%,#080412 100%)" }}
      eyebrow={t("comp.chan.eyebrow")}
      title="🎖 CHAN — Championship of African Nations"
      subtitle={t("comp.chan.sub")}
    />
    <div className="wrap">
      <Card style={{ maxWidth: 560 }}>
        <CardHead title={t("comp.chan.resultsTitle")} right={<Badge variant="gold">{t("comp.chan.bCompleted")}</Badge>} />
        <CardBody>
          <InfoList rows={[
            { k: t("comp.chan.kChampion"), v: "Morocco 🇲🇦", vClassName: "green" },
            { k: t("comp.chan.kRunnerUp"), v: "Congo DR 🇨🇩" },
            { k: t("comp.chan.k3rd"), v: "Tanzania 🇹🇿" },
            { k: t("comp.chan.kTopScorer"), v: "Ayoub El Kaabi — 7 goals" },
            { k: t("comp.chan.kHosts"), v: "🇹🇿 Tanzania · 🇺🇬 Uganda · 🇰🇪 Kenya" },
            { k: t("comp.chan.kNext"), v: "CHAN 2026 — TBC" },
          ]} />
        </CardBody>
      </Card>
    </div>
  </div>
  );
};

export default ChanPage;
