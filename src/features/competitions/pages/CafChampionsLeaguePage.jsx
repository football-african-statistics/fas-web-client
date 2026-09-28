import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import TieList from "../components/TieList";
import CompetitionStages from "../components/CompetitionStages";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Contenido de demostración mientras la competición no esté cargada en la API. */
const draw = [
  { a: "🇪🇬 Al Ahly (EGY)", b: "🇲🇦 Wydad (MAR)", tag: "QF 1" },
  { a: "🇹🇳 Espérance (TUN)", b: "🇳🇬 Enyimba (NGA)", tag: "QF 2" },
  { a: "🇲🇦 Raja Casablanca (MAR)", b: "🇨🇲 Coton Sport (CMR)", tag: "QF 3" },
  { a: "🇿🇦 Mamelodi Sundowns (RSA)", b: "🇸🇳 Teungueth FC (SEN)", tag: "QF 4" },
];

const CafChampionsLeaguePage = () => {
  const { t } = useTranslation();
  // API-first: edición de la CAF CL de la API (grupos + cuadro); fallback al sorteo mock.
  const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.CAF_CL);
  const usingApi = Boolean(competition) && stages.length > 0;
  return (
  <div>
    <PageHero
      style={{ background: "var(--bg2)" }}
      eyebrow={t("comp.cafCl.eyebrow")}
      title={`⭐ ${usingApi ? competition.name : "CAF Champions League 2024/25"}`}
      subtitle={t("comp.cafCl.sub")}
      badges={usingApi ? undefined : <><Badge variant="gold">{t("comp.cafCl.bQf")}</Badge><Badge variant="green">{t("comp.cafCl.b8")}</Badge><Badge variant="blue">{t("comp.cafCl.bCaf")}</Badge></>}
    />
    <div className="wrap">
      {usingApi && <div style={{ marginBottom: 16 }}><CompetitionStages stages={stages} /></div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {!usingApi && (
          <Card>
            <CardHead title={t("comp.cafCl.drawTitle")} />
            <CardBody>
              <TieList ties={draw} variant="gold" />
            </CardBody>
          </Card>
        )}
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
