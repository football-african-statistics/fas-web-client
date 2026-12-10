import { useTranslation } from "react-i18next";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { useCountries } from "../../countries/hooks/useCountries";

/* Cifras de demostración mientras la API no tenga datos. */
const DEMO = { countries: "54", clubs: "1,240+", players: "48K+", comps: "320" };

/**
 * Platform stat grid (design-system .ph-stats). API-first: países, clubes,
 * jugadores y competiciones usan los totales reales (`meta.total`).
 * No se cuenta `items.length`: una página de 2 elementos produciría "2".
 * Sin datos en la API se muestran las cifras de demostración.
 */
const StatsCard = () => {
  const { t } = useTranslation();
  const countries = useCountries({ page: 1, limit: 1 });
  const clubs = useTeams({ page: 1, limit: 1, isNationalTeam: false });
  const players = usePlayers({ page: 1, limit: 1 });
  const competitions = useCompetitions({ page: 1, limit: 1 });

  const totals = {
    countries: countries.data?.meta?.total,
    clubs: clubs.data?.meta?.total,
    players: players.data?.meta?.total,
    comps: competitions.data?.meta?.total,
  };
  const usingApi = Object.values(totals).some((value) => Number(value) > 0);
  const fmt = (n) => Number(n ?? 0).toLocaleString("en-US");
  const values = usingApi
    ? Object.fromEntries(
        Object.entries(totals).map(([key, value]) => [key, fmt(value)]),
      )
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
