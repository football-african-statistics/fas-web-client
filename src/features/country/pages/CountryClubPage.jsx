import IntlParticipation from "../../competitions/components/IntlParticipation";
import { matchesForLeague, standingsForLeague } from "../../apiData/data/apiRegistry";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { participationOf, clubKey } from "../../competitions/data/international";
import PropTypes from "prop-types";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import VideoLink from "../../../components/atoms/VideoLink";
import InfoList from "../../../components/molecules/InfoList";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { findClub, clubSlug, isWomenLeague } from "../data/countryLeagues";
import { useCountrySquads, toPlayer } from "../hooks/useCountrySquads";
import ClubCrest from "../components/ClubCrest";
import ClubHeader from "../components/ClubHeader";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import PlayerTile from "../components/PlayerTile";
import { playerPhotoUrl, playerPhotoCredit } from "../../player/data/playerPhotos";
import { playerPath } from "../../player/data/playerProfile";
import { identityOf, mockProfile, formatEuros, realAvgAge, colorKey, playerValue, squadValueOf, clubContact, clubStaff } from "../data/clubProfile";
import { refereeNamePool } from "../../academies/data/mockAcademies";
import { coachPath, hasCoach } from "../../coaching/data/coachProfile";
import StatBox from "../../../components/atoms/StatBox";
import { useClubMatches, useClubPerformance } from "../hooks/useClubMatches";
import ClubProfileStats from "../components/ClubProfileStats";
import { ClubStatsTab, ClubTransfersTab, ClubLeagueTab, ClubMediaTab } from "../components/ClubTabs";
import { MatchRow } from "../components/LeagueLists";
import { clubStatsTable } from "../data/clubPerformance";
import { completeMatch } from "../data/clubMatches";
import { useCountryStandings } from "../hooks/useCountryStandings";
import { useLeagueMatches, fixturesOf } from "../hooks/useLeagueMatches";
import { clubTransfers } from "../../player/data/playerSeason";
import { playerProfile, useLeaguePlayers } from "../../player/data/playerProfile";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { teamOf } from "../../nationalTeams/data/teams";

const POSITIONS = ["GK", "DF", "MF", "FW"];

/** Plantilla agrupada por posición (porteros, defensas, centrocampistas, delanteros), en mosaico con foto. */
const SquadList = ({ squad, iso, club, countrySlug, shirt }) => {
  const { t } = useTranslation();
  const players = squad.map(toPlayer);
  const groups = [...POSITIONS, null].map((pos) => ({
    pos,
    players: players.filter((p) => (pos ? p.pos === pos : !POSITIONS.includes(p.pos))),
  })).filter((g) => g.players.length);
  return (
    <div>
      {groups.map((g) => (
        <div key={g.pos ?? "other"} style={{ marginBottom: 14 }}>
          <div className="squad-pos-lbl">{t(`pages.countryClub.pos.${g.pos ?? "other"}`)}</div>
          <div className="player-grid">
            {g.players.map((p) => (
              <PlayerTile
                key={`${p.no}-${p.name}`}
                p={p}
                to={playerPath(countrySlug, club, p.name)}
                photo={playerPhotoUrl(iso, club, p.name)}
                credit={playerPhotoCredit(iso, club, p.name)}
                value={formatEuros(playerValue(iso, club, p))}
                shirt={shirt}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

SquadList.propTypes = { squad: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, club: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, shirt: PropTypes.string };

/** Resultado visto desde el club: fecha · G/E/P · rival (local/visitante) · marcador · resumen. */
const ClubResultRow = ({ m, iso, club, to }) => {
  const { t, i18n } = useTranslation();
  const home = m.home.club === club || m.home.team === club;
  const us = home ? m.home : m.away, them = home ? m.away : m.home;
  const res = us.score > them.score ? "W" : us.score < them.score ? "L" : "D";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid var(--border)" }}>
    <Link to={to} style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: "44px 22px 1fr auto", alignItems: "center", gap: 8, padding: "8px 0", color: "var(--text)", textDecoration: "none" }}>
      <span style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{new Date(m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })}</span>
      <span className={`fp ${res === "W" ? "fw" : res === "D" ? "fd" : "fl"}`}>{t(`pages.countryClub.res.${res}`, res)}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0, fontSize: 12, fontWeight: 600 }}>
        <span style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", width: 14 }}>{home ? t("pages.countryClub.homeShort", "H") : t("pages.countryClub.awayShort", "A")}</span>
        <ClubCrest iso={iso} name={them.club ?? them.team} size={16} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{them.team}</span>
      </span>
      <span className="mn" style={{ fontWeight: 800, fontSize: 12 }}>{us.score} – {them.score} <span style={{ color: "var(--blue)", fontWeight: 400 }}>›</span></span>
    </Link>
    <VideoLink to={to} />
    </div>
  );
};
ClubResultRow.propTypes = { m: PropTypes.object.isRequired, iso: PropTypes.string.isRequired, club: PropTypes.string.isRequired, to: PropTypes.string.isRequired };

/** Últimos resultados del club, cada uno con enlace a su resumen. */
const ClubResultsCard = ({ iso, club, countrySlug, all = false }) => {
  const { t } = useTranslation();
  const { matches, season, isLoading, isError, retry } = useClubMatches(iso, club);
  const base = `/country/${countrySlug}/club/${clubSlug(club.name)}`;
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHead
        title={t("pages.countryClub.results", "Results")}
        right={!all && matches.length > 5 ? <Link to={`${base}/results`} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>{t("leagueActivity.viewAll", "View all")} →</Link> : null}
      />
      <CardBody>
        {isLoading ? <StatusMessage kind="loading" />
          : isError ? <StatusMessage kind="error" onRetry={retry} />
          : matches.length === 0 ? <div className="dash-empty">{t("leagueActivity.noResults", "Pending: no public source publishes this league's results yet.")}</div>
            : <>
              {(all ? matches : matches.slice(0, 5)).map((m) => <ClubResultRow key={m.id} m={m} iso={iso} club={club.name} to={`${base}/match/${m.id}`} />)}
              {season && <div style={{ marginTop: 8, fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{t("pages.country.seasonLabel", { season, defaultValue: "Season {{season}}" })}</div>}
            </>}
      </CardBody>
    </Card>
  );
};
ClubResultsCard.propTypes = { iso: PropTypes.string.isRequired, club: PropTypes.object.isRequired, countrySlug: PropTypes.string.isRequired, all: PropTypes.bool };

/** Próximos partidos del club (ESPN), o "pendiente" si la fuente no los publica. */
const ClubFixturesCard = ({ iso, club, countrySlug }) => {
  const { t } = useTranslation();
  const espn = useLeagueMatches(iso).data;
  const leagueMatches = matchesForLeague(club.league, espn);
  const fixtures = leagueMatches ? fixturesOf(leagueMatches).filter((m) => m.home.club === club.name || m.away.club === club.name) : [];
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHead title={`📅 ${t("leagueActivity.upcoming", "Upcoming matches")}`} right={fixtures.length ? <Badge variant="green">{fixtures.length}</Badge> : null} />
      <CardBody>
        {fixtures.length
          ? fixtures.map((m) => <MatchRow key={m.id} m={m} iso={iso} countrySlug={countrySlug} />)
          : <div className="dash-empty">{t("leagueActivity.noFixtures", "Pending: no public source publishes this league's fixtures yet.")}</div>}
      </CardBody>
    </Card>
  );
};
ClubFixturesCard.propTypes = { iso: PropTypes.string.isRequired, club: PropTypes.object.isRequired, countrySlug: PropTypes.string.isRequired };

/** Goles del club en la temporada (partidos completos): [{ m, g, them }]. */
const clubGoals = (club, matches, squads) => {
  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  return matches.filter((m) => m.status === "FT").flatMap((raw) => {
    const m = completeMatch(raw, { h: squadOf(raw.home), a: squadOf(raw.away) });
    const side = m.home.club === club || m.home.team === club ? "h" : "a";
    const them = side === "h" ? m.away.team : m.home.team;
    return (m.goals ?? []).filter((g) => g.side === side && !g.og).map((g) => ({ m, g, them }));
  });
};

const TABS = ["overview", "squad", "staff", "matches", "stats", "transfers", "league", "continental", "media"];
const TAB_ICON = { overview: "🏠", squad: "👥", staff: "🧑‍💼", matches: "🗓", stats: "📈", transfers: "🔁", league: "🏆", continental: "🌍", media: "🎬" };

/** InfoList; `demo` marca los valores de ejemplo (sin fuente real) y no se muestra. */
const MarkedInfoList = ({ rows }) => <InfoList rows={rows.map(({ demo, ...row }) => { void demo; return row; })} />;
MarkedInfoList.propTypes = { rows: PropTypes.arrayOf(PropTypes.object).isRequired };

/** Equipación: muestras de color (camiseta, pantalón, medias) + "Rojo / Blanco". */
const KitValue = ({ kit }) => {
  const { t } = useTranslation();
  const name = (hex) => t(`colors.${colorKey(hex)}`);
  const parts = [kit.shirt, kit.shorts].filter(Boolean);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ display: "inline-flex", gap: 2 }} aria-hidden="true">
        {[kit.shirt, kit.shorts, kit.socks].filter(Boolean).map((c, i) => (
          <span key={i} style={{ width: 12, height: 12, borderRadius: 2, background: c, border: "1px solid var(--border)" }} />
        ))}
      </span>
      {[...new Set(parts.map(name))].join(" / ")}
    </span>
  );
};
KitValue.propTypes = { kit: PropTypes.shape({ shirt: PropTypes.string, shorts: PropTypes.string, socks: PropTypes.string }).isRequired };

/**
 * Ficha de un club de una liga nacional (`/country/:slug/club/:club`): datos de
 * la liga (countryLeagues.js) + entrenador y plantilla reales extraídos de
 * Wikipedia (data/squads/<iso>.json). Contenido marcado como "Datos de ejemplo"
 * hasta que la API tenga los clubes y jugadores de cada país.
 */
const CountryClubPage = () => {
  const { slug, club: clubParam } = useParams();
  const { t, i18n } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const iso = country?.iso ?? null;
  const apiCountry = useApiCountry(iso);
  const club = iso ? findClub(iso, clubParam) : null;
  const squads = useCountrySquads(club ? iso : null);
  const info = club ? squads.data?.[club.name] ?? null : null;
  const { matches, isLoading: matchesLoading, isError: matchesError, retry: retryMatches } = useClubMatches(iso, club);
  const perf = useClubPerformance(iso, club);
  const [params, setParams] = useSearchParams();
  // Competiciones de la CAF: la pestaña solo aparece si el club las ha jugado.
  const intl = club ? participationOf(clubKey(iso, club.name), { kind: "club", gender: isWomenLeague(club.league) ? "women" : "men" }) : [];
  const tabs = intl.length ? TABS : TABS.filter((x) => x !== "continental");
  const tab = tabs.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  const standings = useCountryStandings(club ? iso : null).data;
  const realPlayers = useLeaguePlayers(club ? iso : null).data;


  if (!club && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (!club) {
    return (
      <div className="wrap">
        <StatusMessage kind="notFound" title={t("pages.countryClub.notFound", "Club not found.")} />
      </div>
    );
  }

  const squad = info?.squad ?? [];
  const identity = identityOf(iso, club.name);
  const mock = mockProfile(club.name, { city: club.city, country: country.name });
  const nationalities = new Set(squad.map((p) => toPlayer(p).nat).filter(Boolean)).size;
  const pending = <span className="dim">{t("pages.country.pending", "Pending")}</span>;
  // Contacto y cuerpo técnico generados (no hay fuente pública); nombres del país sin coincidir con nadie real.
  const contact = clubContact(iso, club.name);
  const staff = clubStaff(club.name, refereeNamePool(iso));
  const leagueStandings = standingsForLeague(club.league, standings);
  const standingRow = leagueStandings
    ? leagueStandings.seasons[0].tables.map((table) => ({ table, row: table.rows.find((r) => r.club === club.name) })).find((x) => x.row) ?? null
    : null;

  return (
    <div>
      <ClubHeader
        iso={iso}
        club={club}
        matches={matches}
        status={matchesError ? "error" : matchesLoading ? "loading" : undefined}
        onRetry={retryMatches}
        matchPath={(m) => `/country/${slug}/club/${clubSlug(club.name)}/match/${m.id}`}
        leaguePath={`/country/${slug}/league/${club.league.id}`}
        category={isWomenLeague(club.league) ? t("pages.club.gender.FEMININE", "Women") : t("pages.club.gender.MASCULINE", "Men")}
        shirt={identity.kits?.home?.shirt}
        star={<FavoriteStar kind="club" refId={`/country/${slug}/club/${clubSlug(club.name)}`} to={`/country/${slug}/club/${clubSlug(club.name)}`} label={club.name} sub={club.league.name} iso={iso} />}
      />

      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`}
              onClick={() => setParams(id === TABS[0] ? {} : { tab: id }, { replace: true })}
            >
              {TAB_ICON[id]} {t(`pages.countryClub.tabs.${id}`)}
            </button>
          ))}
        </div>

        {tab === "overview" && (
        <div className="ov-grid ov-side-left">
          <div style={{ minWidth: 0 }}>
            {perf.data && <ClubProfileStats perf={perf.data} leagueName={club.league.name} chartSide="right" defaultMode="bar" />}
          </div>
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.club.details")} />
              <CardBody>
                <MarkedInfoList rows={[
                  { k: t("pages.countryClub.kClubName", "Club name"), v: <>{identity.fullName ?? club.name}{identity.nickname && <div className="dim" style={{ fontSize: "var(--fs-sm)", fontWeight: 400 }}>{identity.nickname}</div>}</> },
                  { k: t("pages.club.kPresident", "President"), v: identity.president && identity.presidentTitle !== "Owner" ? identity.president : pending },
                  { k: t("pages.countryClub.kOwner", "Owner"), v: identity.president && identity.presidentTitle === "Owner" ? identity.president : pending },
                  { k: t("pages.countryClub.kDirector", "General manager"), v: staff.director ?? pending, demo: true },
                  { k: t("pages.club.kFounded", "Founded"), v: identity.founded ?? pending },
                  { k: t("pages.countryClub.kGround", "Stadium / home ground"), v: identity.stadium ?? pending },
                  { k: t("pages.club.kCapacity", "Capacity"), v: identity.capacity ? identity.capacity.toLocaleString(i18n.language) : pending },
                  { k: t("pages.countryClub.kColours", "Kit colours"), v: identity.kits?.home || identity.kits?.away
                    ? <span style={{ display: "inline-grid", gap: 3, justifyItems: "end" }}>{identity.kits?.home && <KitValue kit={identity.kits.home} />}{identity.kits?.away && <KitValue kit={identity.kits.away} />}</span>
                    : pending },
                  { k: t("pages.club.kAddress", "Address"), v: identity.address ?? mock.address, demo: !identity.address },
                  { k: t("pages.club.kWebsite", "Website"), v: identity.website
                    ? <a href={identity.website} target="_blank" rel="noreferrer" style={{ color: "var(--blue)" }}>{identity.website.replace(/^https?:\/\/(www\.)?/, "")}</a>
                    : mock.website, demo: !identity.website },
                  { k: t("agent.email", "Email"), v: <span style={{ wordBreak: "break-all" }}>{contact.email}</span>, demo: true },
                  { k: t("pages.countryClub.kPhone", "Phone"), v: <span className="mn">{contact.phone}</span>, demo: true },
                ]} />
              </CardBody>
            </Card>
          </div>
        </div>
        )}
        {tab === "staff" && (
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.countryClub.staffTitle", "Coaching staff")} />
              <CardBody>
                <MarkedInfoList rows={[
                  { k: t("pages.club.kHeadCoach", "Head Coach"), v: info?.coach
                    ? <>{hasCoach(iso, club.name) ? <Link to={coachPath(iso, club.name)} style={{ color: "inherit" }}>{info.coach}</Link> : info.coach}{info.coachRole === "interim" && <> <Badge variant="gold">{t("pages.countryClub.interim", "Interim")}</Badge></>}</>
                    : pending, vClassName: info?.coach ? "gold" : undefined },
                  ...["assistant", "fitness", "goalkeeping", "physio", "kitman", "groundsman"].map((role) => ({ k: t(`pages.countryClub.staff.${role}`), v: staff[role] ?? pending, demo: true })),
                ]} />
              </CardBody>
            </Card>
        )}
        {tab === "squad" && (
          <>
            <Card style={{ marginBottom: 14 }}>
              <CardHead
                title={t("pages.countryClub.squad", "Squad")}
                right={squad.length ? <Badge variant="green">{squad.length}</Badge> : null}
              />
              <CardBody>
                <div className="stat-grid sg4" style={{ marginBottom: 14 }}>
                  <StatBox value={squad.length || "—"} label={t("pages.club.kSquadSize", "Squad size")} variant="green" />
                  <StatBox value={realAvgAge(identity) ?? mock.avgAge} label={t("pages.club.kAvgAge", "Average age")} variant="white" />
                  <StatBox value={nationalities || "—"} label={t("pages.club.kNationalities", "Nationalities")} variant="blue" />
                  <StatBox value={formatEuros(squad.length ? squadValueOf(iso, club.name, squad.map(toPlayer)) : mock.squadValue)} label={t("pages.club.kSquadValue", "Squad value")} variant="gold" />
                </div>
                {squad.length > 0
                  ? <SquadList squad={squad} iso={iso} club={club.name} countrySlug={slug} shirt={identity.kits?.home?.shirt} />
                  : <div className="dash-empty">{squads.isLoading ? t("status.loading", "Loading…") : t("pages.countryClub.squadPending", "Squad list pending: no public source lists this club's current players yet.")}</div>}
              </CardBody>
            </Card>
          </>
        )}
        {tab === "matches" && (
          <div className="grid-2 grid-half">
            <ClubFixturesCard iso={iso} club={club} countrySlug={slug} />
            <ClubResultsCard iso={iso} club={club} countrySlug={slug} all />
          </div>
        )}
        {tab === "stats" && <ClubStatsTab rows={clubStatsTable(club.name, matches, squads.data)} played={matches.filter((m) => m.status === "FT").length} />}
        {tab === "transfers" && (
          <ClubTransfersTab
            transfers={clubTransfers({ iso, club: club.name, squads: squads.data, profileOf: (owner, pl) => playerProfile({ iso, club: owner, player: toPlayer(pl), real: realPlayers?.[clubSlug(owner)]?.[clubSlug(toPlayer(pl).name)], country: country.name }) })}
            iso={iso}
            countrySlug={slug}
          />
        )}
        {tab === "league" && (
          <>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.club.kCompetition", "Competition")} />
              <CardBody>
                <MarkedInfoList rows={[
                  { k: t("pages.club.kFederation", "Federation"), v: teamOf(iso, "men")?.association ?? pending },
                  { k: t("pages.club.kCompetition", "Competition"), v: <Link to={`/country/${slug}/league/${club.league.id}`} style={{ color: "inherit" }}>{club.league.name}</Link>, vClassName: "blue" },
                  ...(club.group ? [{ k: t("pages.countryClub.groupLabel", "Group"), v: club.group }] : []),
                  { k: t("pages.club.kCategory", "Category"), v: isWomenLeague(club.league) ? t("pages.club.gender.FEMININE", "Women") : t("pages.club.gender.MASCULINE", "Men") },
                ]} />
              </CardBody>
            </Card>
            <ClubLeagueTab club={club} iso={iso} countrySlug={slug} row={standingRow?.row ?? null} table={standingRow?.table ?? null} />
          </>
        )}
        {tab === "continental" && <IntlParticipation entries={intl} teamKey={clubKey(iso, club.name)} />}
        {tab === "media" && <ClubMediaTab goals={clubGoals(club.name, matches, squads.data)} squad={squad.map(toPlayer)} iso={iso} club={club.name} countrySlug={slug} clubPath={`/country/${slug}/club/${clubSlug(club.name)}`} />}
      </div>
    </div>
  );
};

export default CountryClubPage;
