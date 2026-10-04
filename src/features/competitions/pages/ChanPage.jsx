import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import CompetitionStages from "../components/CompetitionStages";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

const ChanPage = () => {
  const { t } = useTranslation();
  // API-first: edición del CHAN de la API con sus fases; fallback al resumen mock.
  const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.CHAN);
  const usingApi = Boolean(competition) && stages.length > 0;
  return (
  <div>
    <PageHero
      style={{ background: "var(--bg2)" }}
      eyebrow={t("comp.chan.eyebrow")}
      title={`🎖 ${usingApi ? competition.name : "CHAN — Championship of African Nations"}`}
      subtitle={t("comp.chan.sub")}
    />
    <div className="wrap">
      {usingApi ? (
        <CompetitionStages stages={stages} />
      ) : (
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
      )}
    </div>
  </div>
  );
};

export default ChanPage;
