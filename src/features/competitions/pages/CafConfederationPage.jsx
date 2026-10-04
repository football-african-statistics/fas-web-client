import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import TieList from "../components/TieList";
import CompetitionStages from "../components/CompetitionStages";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Contenido de demostración mientras la competición no esté cargada en la API. */
const draw = [
  { a: "🇩🇿 USM Alger (ALG)", b: "🇳🇬 Rivers United (NGA)", tag: "SF 1" },
  { a: "🇸🇳 Casa Sports (SEN)", b: "🇨🇮 ASEC Mimosas (CIV)", tag: "SF 2" },
];

const CafConfederationPage = () => {
  const { t } = useTranslation();
  // API-first: edición de la Copa Confederación de la API; fallback al sorteo mock.
  const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.CAF_CC);
  const usingApi = Boolean(competition) && stages.length > 0;
  return (
  <div>
    <PageHero
      style={{ background: "var(--bg2)" }}
      eyebrow={t("comp.cafConf.eyebrow")}
      title={`🌐 ${usingApi ? competition.name : "CAF Confederation Cup 2024/25"}`}
      subtitle={t("comp.cafConf.sub")}
      badges={usingApi ? undefined : <><Badge variant="blue">{t("comp.cafConf.bSf")}</Badge><Badge variant="green">{t("comp.cafConf.b4")}</Badge></>}
    />
    <div className="wrap">
      {usingApi ? (
        <CompetitionStages stages={stages} variant="blue" />
      ) : (
        <Card style={{ maxWidth: 560 }}>
          <CardHead title={t("comp.cafConf.drawTitle")} />
          <CardBody>
            <TieList ties={draw} variant="blue" />
          </CardBody>
        </Card>
      )}
    </div>
  </div>
  );
};

export default CafConfederationPage;
