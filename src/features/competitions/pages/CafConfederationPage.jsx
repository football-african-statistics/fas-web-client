import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** CAF Confederation Cup: datos reales de ESPN; la edición de la API (si está cargada) en el Resumen. */
const CafConfederationPage = () => <InternationalCompetitionPage code="caf-conf" apiCode={COMPETITION_CODES.CAF_CC} />;

export default CafConfederationPage;
