import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** CHAN: datos reales de ESPN; la edición de la API (si está cargada) en el Resumen. */
const ChanPage = () => <InternationalCompetitionPage code="chan" apiCode={COMPETITION_CODES.CHAN} />;

export default ChanPage;
