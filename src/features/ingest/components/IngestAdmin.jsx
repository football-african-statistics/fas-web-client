import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import ManualMatchForm from "./ManualMatchForm";
import FileImport from "./FileImport";
import MatchesTable from "./MatchesTable";
import IngestJobsTable from "./IngestJobsTable";

/**
 * Épica 5 — Ingesta de datos y OCR. Agrupa la carga manual, la importación por
 * Excel y la extracción por OCR (con progreso), más el historial de trabajos y
 * la tabla de partidos resultante. Todo mock (dataSlice + ingestService); se
 * monta en el panel admin oculto.
 */
const IngestAdmin = () => {
  const { t } = useTranslation();

  return (
    <>
      <DashSection id="ingest" title={t("sections.ingest")} icon="📥">
        <ManualMatchForm />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
          <FileImport kind="excel" />
          <FileImport kind="ocr" />
        </div>
        <IngestJobsTable />
      </DashSection>

      <DashSection id="matchRecords" title={t("sections.matchRecords")} icon="⚽">
        <MatchesTable />
      </DashSection>
    </>
  );
};

export default IngestAdmin;
