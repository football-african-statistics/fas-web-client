import PropTypes from "prop-types";
import { standingsForLeague } from "../../apiData/data/apiRegistry";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatDayMonthYear } from "../../../lib/dateTime";
import PersonHeader from "../../../components/molecules/PersonHeader";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import TabBar from "../../../components/molecules/TabBar";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import PlayerTile, { Silhouette } from "../../country/components/PlayerTile";
import { FormationPitch } from "../../country/components/ClubHeader";
import { useLeagueMatches } from "../../country/hooks/useLeagueMatches";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import { identityOf, formatEuros, playerValue } from "../../country/data/clubProfile";
import { playerPath } from "../../player/data/playerProfile";
import { playerPhotoUrl, playerPhotoCredit } from "../../player/data/playerPhotos";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { findClub, clubSlug } from "../../country/data/countryLeagues";
import { useCountryStandings } from "../../country/hooks/useCountryStandings";
import { useClubMatches, clubMatchesFrom } from "../../country/hooks/useClubMatches";
import { mainFormationOf, clubSummary } from "../../country/data/clubMatches";
import CoachMatchesTab from "../components/CoachMatchesTab";
import ClubCrest from "../../country/components/ClubCrest";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { coachOf, coachProfile, coachPerformance, coachPath } from "../data/coachProfile";

/** Tabla de trayectoria (club, desde–hasta); los clubes de la liga del país enlazan a su ficha. */
const Career = ({ rows, iso, countrySlug, current }) => {
  const { t } = useTranslation();
  return (
    <table>
      <thead><tr><th>{t("standings.club", "Club")}</th><th className="r">{t("coach.period", "Period")}</th></tr></thead>
      <tbody>
        {[...rows].reverse().map(([club, from, to], i) => {
          const known = findClub(iso, clubSlug(club));
          return (
            <tr key={`${club}-${from}-${i}`}>
              <td style={{ fontWeight: club === current ? 800 : 600 }}>
                {known
                  ? <Link to={`/country/${countrySlug}/club/${clubSlug(known.name)}`} style={{ color: "var(--text)", display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={known.name} size={16} />{club}</Link>
                  : club}
              </td>
              <td style={{ textAlign: "right" }}><span className="mn">{from ?? "?"} – {to ?? t("coach.present", "present")}</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
Career.propTypes = { rows: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, current: PropTypes.string };

const TABS = ["overview", "matches", "squad", "career"];
const TAB_ICON = { overview: "🏠", matches: "🗓", squad: "👥", career: "🧭" };

/**
 * Ficha del entrenador de un club de liga (`/coaches/:iso/:club`): perfil,
 * club actual (con su clasificación y últimos resultados), trayectoria como
 * entrenador y como jugador. Datos reales de Wikipedia / Wikidata; lo que
 * falta, generado (coachProfile.js). Mismo diseño que la del jugador: cabecera
 * con la temporada de su equipo y su sistema, y pestañas (`?tab=`): Resumen
 * (perfil frente a los entrenadores de su liga), Partidos, Plantilla y Trayectoria.
 */
const ClubCoachPage = () => {
  const { iso: isoParam, club: clubParam } = useParams();
  const { t } = useTranslation();
  const iso = String(isoParam ?? "").toUpperCase();
  const apiCountry = useApiCountry(iso || null);
  const country = AFRICA_COUNTRIES[iso] ?? null;
  const rec = coachOf(iso, clubParam);
  const club = rec?.club ?? null;
  const standings = useCountryStandings(club ? iso : null).data;
  const { matches } = useClubMatches(club ? iso : null, club);
  const espn = useLeagueMatches(club ? iso : null).data;
  const squads = useCountrySquads(club ? iso : null);
  const [params] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  if (!rec && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (!rec || !country) return <div className="wrap"><StatusMessage kind="notFound" title={t("coach.notFound", "Coach not found.")} /></div>;

  const base = coachProfile(iso, rec);
  // Con alineaciones reales (ESPN), el sistema que más usa su equipo.
  const main = mainFormationOf(club.name, matches);
  const p = main.real ? { ...base, formation: main.formation, mock: base.mock.filter((k) => k !== "formation") } : base;
  const leagueStandings = standingsForLeague(club.league, standings);
  const row = leagueStandings
    ? leagueStandings.seasons[0].tables.flatMap((tb) => tb.rows).find((r) => r.club === club.name)
    : null;
  const clubPath = `/country/${country.slug}/club/${clubSlug(club.name)}`;
  // Resultados de la temporada de cada club de la liga (los mismos que sus fichas) para el perfil.
  const summaries = Object.fromEntries(club.league.teams.map(([n]) => [n, clubSummary(n, clubMatchesFrom({ name: n, league: club.league }, standings, espn).matches)]));
  const perf = coachPerformance(iso, club.name, club.league, summaries);
  const born = formatDayMonthYear(p.born);
  const posLabel = (x) => t(`coach.positions.${x}`, x.charAt(0).toUpperCase() + x.slice(1));

  const sum = clubSummary(club.name, matches);
  const winPct = sum.played ? Math.round((sum.w.total * 100) / sum.played) : 0;
  const shirt = identityOf(iso, club.name).kits?.home?.shirt;
  const squad = (squads.data?.[club.name]?.squad ?? []).map(toPlayer);
  const positions = ["GK", "DF", "MF", "FW", null].map((pos) => ({ pos, list: squad.filter((x) => (pos ? x.pos === pos : !["GK", "DF", "MF", "FW"].includes(x.pos))) })).filter((g) => g.list.length);

  return (
    <div>
      <PersonHeader
        photo={<Silhouette shirt="#2d3748" />}
        name={p.name}
        star={<FavoriteStar kind="coach" refId={coachPath(iso, club.name)} to={coachPath(iso, club.name)} label={p.name} sub={club.name} club={club.name} iso={iso} />}
        lines={[
          <Link key="c" to={clubPath} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text)", fontWeight: 700 }}><ClubCrest iso={iso} name={club.name} size={16} />{club.name}</Link>,
          [p.nationality, t("coach.age", { count: p.age, defaultValue: "{{count}} years old" })].filter(Boolean).join(" · "),
        ]}
        badges={<><Badge variant="gold">{p.licence}</Badge><Badge variant="dim">{t("coach.since", { year: p.appointed, defaultValue: "since {{year}}" })}</Badge></>}
        stats={[
          { label: t("pages.countryClub.hero.played", "Matches played"), value: sum.played },
          { label: t("pages.countryClub.hero.wins", "Wins"), value: sum.w.total, sub: `(${sum.w.home} - ${sum.w.away})`, color: "var(--green)" },
          { label: t("pages.countryClub.hero.draws", "Draws"), value: sum.d.total, sub: `(${sum.d.home} - ${sum.d.away})`, color: "var(--text2)" },
          { label: t("pages.countryClub.hero.losses", "Losses"), value: sum.l.total, sub: `(${sum.l.home} - ${sum.l.away})`, color: "var(--red)" },
          { label: t("coach.winPct", "Win rate"), value: `${winPct}%`, color: "var(--gold)" },
          { label: t("pages.countryClub.hero.goals", "Goals"), value: `${sum.gf} - ${sum.ga}`, sub: `(${sum.gf - sum.ga >= 0 ? "+" : ""}${sum.gf - sum.ga})` },
        ]}
        aside={<>
          <div className="ch-lbl">{t("coach.formation", "Preferred formation")}</div>
          <div className="ch-formation">{p.formation}</div>
          <FormationPitch formation={p.formation} color={shirt ?? undefined} />
        </>}
      />
      <div className="wrap">
        <TabBar active={tab} tabs={TABS.map((id) => ({ id, icon: TAB_ICON[id], label: t(`coach.tabs.${id}`) }))} />

        {tab === "overview" && (
          <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
              {perf && (
                <ClubProfileStats
                  perf={perf}
                  leagueName={club.league.name}
                  labelPrefix="coach.perf.m"
                  title={t("coach.perf.title", "Coach stats")}
                  avgLabel={t("nationalTeams.perf.value", "Value")}
                  note={t("coach.perf.note", { count: perf.clubs, league: club.league.name, defaultValue: "Compared with the {{count}} coaches of {{league}} (their teams' season)" })}
                />
              )}
            </div>
            <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("coach.profile", "Profile")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("browse.nationality", "Nationality"), v: p.nationality },
                  { k: t("coach.born", "Born"), v: `${born} (${t("coach.age", { count: p.age, defaultValue: "{{count}} years old" })})` },
                  { k: t("coach.birthPlace", "Place of birth"), v: p.birthPlace ?? "—" },
                  { k: t("coach.playerPosition", "Position as a player"), v: posLabel(p.position) },
                  { k: t("browse.license", "Licence"), v: p.licence },
                  { k: t("coach.formation", "Preferred formation"), v: p.formation },
                ]} />
              </CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("coach.currentClub", "Current club")} />
              <CardBody>
                <Link to={clubPath} style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text)", marginBottom: 10 }}>
                  <ClubCrest iso={iso} name={club.name} size={40} />
                  <span><span style={{ fontWeight: 800, fontSize: 15 }}>{club.name}</span><br /><span style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{[club.city, country.name].filter(Boolean).join(", ")}</span></span>
                </Link>
                <InfoList rows={[
                  { k: t("pages.club.kCompetition", "Competition"), v: <Link to={`/country/${country.slug}/league/${club.league.id}`} style={{ color: "var(--blue)" }}>{club.league.name}</Link> },
                  { k: t("coach.appointed", "Appointed"), v: p.appointed },
                  { k: t("coach.contractUntil", "Contract until"), v: p.contractUntil },
                  ...(row ? [
                    { k: t("coach.position", "League position"), v: `#${row.pos} · ${row.pts} ${t("standings.col.pts", "Pts")}`, vClassName: "green" },
                    { k: t("coach.record", "Season record"), v: `${row.pld} ${t("standings.col.pld", "P")} · ${row.w}-${row.d}-${row.l} · ${row.gf}:${row.ga}` },
                  ] : []),
                ]} />
              </CardBody>
            </Card>
            </div>
          </div>
        )}

        {tab === "matches" && <CoachMatchesTab club={club.name} matches={matches} squads={squads.data} iso={iso} clubPath={clubPath} />}

        {tab === "squad" && (
          <Card>
            <CardHead title={t("pages.countryClub.squad", "Squad")} right={<Badge variant="green">{squad.length}</Badge>} />
            <CardBody>
              {squad.length === 0 && <div className="dash-empty">{squads.isLoading ? t("status.loading", "Loading…") : t("pages.countryClub.squadPending", "Squad list pending: no public source lists this club's current players yet.")}</div>}
              {positions.map((g) => (
                <div key={g.pos ?? "other"} style={{ marginBottom: 14 }}>
                  <div className="squad-pos-lbl">{t(`pages.countryClub.pos.${g.pos ?? "other"}`)}</div>
                  <div className="player-grid">
                    {g.list.map((pl) => (
                      <PlayerTile key={`${pl.no}-${pl.name}`} p={pl} to={playerPath(country.slug, club.name, pl.name)} photo={playerPhotoUrl(iso, club.name, pl.name)} credit={playerPhotoCredit(iso, club.name, pl.name)} value={formatEuros(playerValue(iso, club.name, pl))} shirt={shirt} />
                    ))}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {tab === "career" && (
          <div className="grid-2 grid-half">
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("coach.coachingCareer", "Coaching career")} right={<Badge variant="green">{p.coached.length}</Badge>} />
              <Career rows={p.coached} iso={iso} countrySlug={country.slug} current={club.name} />
            </Card>
            <Card>
              <CardHead title={t("coach.playingCareer", "Playing career")} right={<Badge variant="blue">{p.played.length}</Badge>} />
              <Career rows={p.played} iso={iso} countrySlug={country.slug} />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubCoachPage;
