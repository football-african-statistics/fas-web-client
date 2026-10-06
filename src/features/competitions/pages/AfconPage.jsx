import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Copa Africana de Naciones: datos reales de ESPN; la edición de la API (si está cargada) en el Resumen. */
const AfconPage = () => <InternationalCompetitionPage code="afcon" apiCode={COMPETITION_CODES.AFCON} />;

export default AfconPage;
