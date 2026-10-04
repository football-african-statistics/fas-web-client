import { useTranslation } from "react-i18next";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";

/* Cifras de demostración mientras la API no tenga datos. */
const DEMO = { countries: "54", clubs: "1,240+", players: "48K+", comps: "320" };

/**
 * Platform stat grid (design-system .ph-stats). API-first: clubes, jugadores y
 * competiciones son los totales reales (`meta.total`); los 54 países de África
 * son fijos. Sin datos en la API se muestran las cifras de demostración.
 */
const StatsCard = () => {
  const { t } = useTranslation();
  const teams = useTeams({ page: 1, limit: 500 });
  const players = usePlayers({ page: 1, limit: 1 });
  const competitions = useCompetitions({ page: 1, limit: 1 });

  const clubs = (teams.data?.items ?? []).filter((tm) => !tm.isNationalTeam).length;
  const playersTotal = players.data?.meta?.total ?? 0;
  const usingApi = clubs > 0 || playersTotal > 0;
  const fmt = (n) => Number(n ?? 0).toLocaleString("en-US");
  const values = usingApi
    ? { countries: "54", clubs: fmt(clubs), players: fmt(playersTotal), comps: fmt(competitions.data?.meta?.total) }
    : DEMO;

  return (
    <div className="ph-stats">
      {Object.entries(values).map(([key, value]) => (
        <div className="ph-stat" key={key}>
          <div className="ph-stat-val">{value}</div>
          <div className="ph-stat-lbl">{t(`home.stats.${key}`)}</div>
        </div>
      ))}
    </div>
  );
};

export default StatsCard;
