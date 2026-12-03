import { clubCrestSrc } from "../data/clubBadge";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { clubSlug, leagueLabel } from "../data/countryLeagues";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import EntityLogo from "../../../components/atoms/EntityLogo";
import { leagueLogoUrl } from "../data/leagueLogos";
import { standingsIndexOf } from "../hooks/useCountryStandings";


const leagueShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  tier: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  sponsorName: PropTypes.string,
  season: PropTypes.string,
  noteKey: PropTypes.string,
  teams: PropTypes.arrayOf(PropTypes.array).isRequired,
});

/**
 * Divisiones de un país a partir de sus ligas reales (data/countryLeagues.js),
 * como mosaico de escudos: logo de la liga (o escudo de la federación), la
 * temporada debajo y el nombre. Las ligas con equipos abren su vista de equipos
 * (`/country/:slug/league/:league`); las demás se ven atenuadas.
 */
export const LeagueDivisionCards = ({ leagues, countrySlug }) => {
  const { t } = useTranslation();
  const standings = standingsIndexOf(leagues[0]?.id.slice(0, 2));
  return (
    <CrestGrid>
      {leagues.map((l) => {
        const hasTeams = l.teams.length > 0;
        const info = [
          l.cup ? t("pages.country.cupLabel", "Cup") : t("pages.country.divisionN", { n: l.tier, defaultValue: "Division {{n}}" }),
          hasTeams ? t("pages.country.clubsCount", { count: l.teams.length, defaultValue: "{{count}} clubs" }) : t("pages.country.teamsPending", "Club list pending"),
          standings?.league === l.id ? `${t("standings.title", "Standings")} ${standings.seasons[0]}` : null,
        ].filter(Boolean).join(" · ");
        return (
          <CrestTile
            key={l.id}
            to={hasTeams ? `/country/${countrySlug}/league/${l.id}` : undefined}
            src={leagueLogoUrl(l.id)}
            name={leagueLabel(l, t)}
            caption={hasTeams ? (l.season ?? l.champion ?? null) : t("pages.country.pending")}
            title={`${leagueLabel(l, t)} · ${info}`}
            dim={!hasTeams}
          />
        );
      })}
    </CrestGrid>
  );
};

LeagueDivisionCards.propTypes = {
  leagues: PropTypes.arrayOf(leagueShape).isRequired,
  countrySlug: PropTypes.string.isRequired,
};

/** Agrupa los equipos por grupo/conferencia (si la liga se juega así). */
const byGroup = (teams) => {
  const groups = new Map();
  teams.forEach(([name, city, group]) => {
    const key = group ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ name, city });
  });
  return [...groups.entries()];
};

/**
 * "Equipos por liga": pestañas con las ligas del país que tienen listado (cada
 * una con su URL) y la cuadrícula de equipos de la elegida (con temporada y
 * fuente), en mosaico de escudos con la ciudad debajo. Cada equipo abre su ficha
 * (`/country/:slug/club/:club`); entrenador y nº de jugadores (`squads`:
 * data/squads/<iso>.json) van en el texto emergente.
 */
export const LeagueTeamsSection = ({ data, selectedId, countrySlug, iso, squads }) => {
  const { t } = useTranslation();
  const selected = data.leagues.find((l) => l.id === selectedId) ?? null;
  // Solo las ligas del mismo sexo que la elegida (masculinas o femenina).
  const withTeams = data.leagues.filter((l) => l.teams.length > 0 && Boolean(l.gender) === Boolean(selected?.gender));
  if (withTeams.length === 0) return null;
  const league = withTeams.find((l) => l.id === selectedId) ?? withTeams[0];
  const groups = byGroup(league.teams);

  return (
    <Card>
      <CardHead
        title={`🏟 ${t("pages.country.teamsByLeague", "Teams by league")}`}
      />
      <CardBody>
        {withTeams.length > 1 && (
          <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {withTeams.map((l) => (
              <Link
                key={l.id}
                to={`/country/${countrySlug}/league/${l.id}`}
                role="tab"
                aria-selected={l.id === league.id}
                className={`dash-btn ${l.id === league.id ? "dash-btn-g" : "dash-btn-o"}`}
                style={{ textDecoration: "none" }}
              >
                {l.name}
              </Link>
            ))}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <EntityLogo src={leagueLogoUrl(league.id)} name={league.name} size={36} />
            <div>
            <div style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 800 }}>{league.name}</div>
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
              {[
                league.sponsorName,
                league.season ? t("pages.country.seasonLabel", { season: league.season, defaultValue: "Season {{season}}" }) : null,
                t("pages.country.clubsCount", { count: league.teams.length, defaultValue: "{{count}} clubs" }),
              ].filter(Boolean).join(" · ")}
            </div>
            </div>
          </div>
        </div>
        {league.noteKey && <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)", marginBottom: 10 }}>{t(`pages.country.leagueNotes.${league.noteKey}`)}</div>}

        {groups.map(([group, teams]) => (
          <div key={group || "all"} style={{ marginBottom: 12 }}>
            {group && <div className="squad-pos-lbl">{t("pages.country.group", { group, defaultValue: "Group {{group}}" })}</div>}
            <div style={{ marginTop: group ? 6 : 0 }}>
              <CrestGrid>
                {teams.map((tm) => {
                  const info = squads?.[tm.name];
                  return (
                    <CrestTile
                      key={tm.name}
                      to={`/country/${countrySlug}/club/${clubSlug(tm.name)}`}
                      src={clubCrestSrc(iso, tm.name)}
                      name={tm.name}
                      caption={tm.city ?? null}
                      title={[
                        tm.name,
                        tm.city,
                        info?.coach && `${t("pages.countryClub.coach", "Head coach")}: ${info.coach}`,
                        info?.squad?.length > 0 && `${t("pages.countryClub.players", "Players")}: ${info.squad.length}`,
                      ].filter(Boolean).join(" · ")}
                    />
                  );
                })}
              </CrestGrid>
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
};

LeagueTeamsSection.propTypes = {
  data: PropTypes.shape({ source: PropTypes.string.isRequired, leagues: PropTypes.arrayOf(leagueShape).isRequired }).isRequired,
  selectedId: PropTypes.string,
  countrySlug: PropTypes.string.isRequired,
  iso: PropTypes.string,
  squads: PropTypes.object,
};
