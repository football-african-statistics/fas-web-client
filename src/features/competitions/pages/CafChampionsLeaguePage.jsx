import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** CAF Champions League: datos reales de ESPN; la edición de la API (si está cargada) en el Resumen. */
const CafChampionsLeaguePage = () => <InternationalCompetitionPage code="caf-cl" apiCode={COMPETITION_CODES.CAF_CL} />;

export default CafChampionsLeaguePage;
