import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import PlayersByCountry from "../components/PlayersByCountry";
import FasPlayersDirectory from "../components/FasPlayersDirectory";

/**
 * Directorio público de jugadores (`/player`): los de FAS en mosaico
 * (FasPlayersDirectory: plantillas de las ligas africanas —con los jugadores de
 * la API ya combinados por `loadCountrySquads`— y convocados en el extranjero),
 * cada uno enlazado a su ficha. Mismo diseño que el resto del menú principal.
 */
const PlayersListPage = () => {
  const { t } = useTranslation();
  return (
    <div>
      <PageHero
        eyebrow={t("nav.playersTitle", "Players")}
        title={`👤 ${t("nav.playersTitle", "Players")}`}
        subtitle={t("fasPlayers.sub", "African league squads and internationals playing abroad")}
      />
      <div className="wrap">
        <FasPlayersDirectory />
        <PlayersByCountry />
      </div>
    </div>
  );
};

export default PlayersListPage;
