import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { COMPETITION_CODES } from "../utils/competitionHelpers";

/** Clasificación africana al Mundial: datos reales de ESPN; la edición de la API (si está cargada) en el Resumen. */
const WorldCupQualifiersPage = () => <InternationalCompetitionPage code="wc-qualifiers" apiCode={COMPETITION_CODES.WCQ} />;

export default WorldCupQualifiersPage;
