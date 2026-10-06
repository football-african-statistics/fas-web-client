import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useCoaches } from "../hooks/useCoaching";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName } from "../../../lib/entityFormat";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { COUNTRY_LEAGUES, clubSlug } from "../../country/data/countryLeagues";
import { matchesCountry } from "../../country/data/fifaCodes";
import squadsSummary from "../../country/data/squadsSummary.json";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { useCountrySquads } from "../../country/hooks/useCountrySquads";
import ClubCrest from "../../country/components/ClubCrest";
import { coachPath } from "../data/coachProfile";
import { CountryPicker, CountryGrid, PendingCountry, Flag } from "../../country/components/CountryBrowse";

const coachCounts = Object.fromEntries(Object.entries(squadsSummary).map(([iso, s]) => [iso, s.coaches]));

/**
 * Entrenadores por país (`/coaches`).
 * - Entrenadores de la API (perfil en `/coach?coach=<id>`), filtrados por
 *   nacionalidad cuando se elige un país.
 * - Entrenadores actuales de los clubes de cada país (Wikipedia, data/squads),
 *   enlazados a la ficha del club. Sin país elegido, cuadrícula de los 54
 *   países con su número de entrenadores (los que no tienen, pendientes).
 */
const CoachesDirectoryPage = () => {
  const { t } = useTranslation();
  const [iso, setIso] = useCountryFilter();
  const country = iso ? AFRICA_COUNTRIES[iso] : null;
  const apiCoaches = useCoaches({ page: 1, limit: 500 }).data?.items ?? [];
  const teams = useTeams({ page: 1, limit: 500 }).data?.items ?? [];
  const teamName = (id) => teams.find((tm) => tm.id === id)?.name;
  const shownApi = country ? apiCoaches.filter((c) => matchesCountry(c.nationality, iso, country.name)) : apiCoaches;
  const squads = useCountrySquads(iso).data;

  // Entrenadores de los clubes del país, en el orden de sus ligas.
  const clubCoaches = iso
    ? (COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([club]) => ({ club, league: l.name, info: squads?.[club] })))
      .filter((r) => r.info?.coach)
    : [];

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("browse.coachesEyebrow", "Coaches")}
        title={`🧑‍💼 ${t("browse.coachesTitle", "Coaches by country")}`}
        subtitle={t("browse.coachesSub", "Head coaches of the clubs in every African country.")}
      />
      <div className="wrap">
        <div style={{ marginBottom: 14 }}>
          <CountryPicker value={iso} onChange={setIso} counts={coachCounts} />
        </div>

        {shownApi.length > 0 && (
          <Card style={{ marginBottom: 14, overflowX: "auto" }}>
            <CardHead title={t("browse.onPlatform", "On FAS")} right={<Badge variant="green">{shownApi.length}</Badge>} />
            <table>
              <thead><tr><th>{t("browse.name", "Name")}</th><th>{t("browse.nationality", "Nationality")}</th><th>{t("browse.team", "Team")}</th><th>{t("browse.license", "Licence")}</th></tr></thead>
              <tbody>
                {shownApi.map((c) => (
                  <tr key={c.id}>
                    <td><Link to={`/coach?coach=${c.id}`} style={{ fontWeight: 700, color: "var(--text)" }}>{fullName(c)}</Link></td>
                    <td>{c.nationality || "—"}</td>
                    <td>{teamName(c.currentTeamId) ?? "—"}</td>
                    <td>{c.licenseType || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        <Card style={{ overflowX: "auto" }}>
          <CardHead
            title={country
              ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Flag iso={iso} /> {t("browse.clubCoachesOf", { country: country.name, defaultValue: "Club coaches · {{country}}" })}</span>
              : t("browse.clubCoaches", "Club coaches by country")}
          />
          {!iso ? (
            <CardBody><CountryGrid counts={coachCounts} unit={t("browse.coachesUnit", "coaches")} onPick={setIso} /></CardBody>
          ) : clubCoaches.length === 0 ? (
            <CardBody><PendingCountry iso={iso} what={t("browse.coachesWhat", "club coaches")} /></CardBody>
          ) : (
            <table>
              <thead><tr><th>{t("browse.name", "Name")}</th><th>{t("browse.club", "Club")}</th><th>{t("browse.league", "League")}</th></tr></thead>
              <tbody>
                {clubCoaches.map((r) => (
                  <tr key={r.club}>
                    <td style={{ fontWeight: 700 }}>
                      <Link to={coachPath(iso, r.club)} style={{ color: "var(--text)" }}>{r.info.coach}</Link>
                      {r.info.coachRole === "interim" && <> <Badge variant="gold">{t("pages.countryClub.interim", "Interim")}</Badge></>}
                    </td>
                    <td><Link to={`/country/${country.slug}/club/${clubSlug(r.club)}`} style={{ color: "var(--blue)", display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={r.club} size={18} />{r.club}</Link></td>
                    <td className="dim">{r.league}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
};

export default CoachesDirectoryPage;
