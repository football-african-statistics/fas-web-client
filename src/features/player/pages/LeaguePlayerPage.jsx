import PropTypes from "prop-types";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PlayerHeader from "../components/PlayerHeader";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import CompareLink from "../../compare/components/CompareLink";
import { identityOf, clubContact } from "../../country/data/clubProfile";
import { agentOfPlayer, agentPath } from "../../directories/data/mockAgents";
import { playerPhotoUrl, playerPhotoCredit } from "../data/playerPhotos";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { findClub, clubSlug } from "../../country/data/countryLeagues";
import { formatEuros } from "../../country/data/clubProfile";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import { useClubMatches, useLeagueStats } from "../../country/hooks/useClubMatches";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import PlayerProfileCard from "../components/PlayerProfileCard";
import { PlayerSeasonTab, PlayerMatchesTab, PlayerHighlightsTab, PlayerStatsTab, PlayerTransfersTab, PlayerMediaTab } from "../components/PlayerTabs";
import { playerPerformance, playerTransfers } from "../data/playerSeason";
import ClubCrest from "../../country/components/ClubCrest";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { playerProfile, playerSlug, seasonStats, useLeaguePlayers } from "../data/playerProfile";

const POS_LABEL = { GK: "Goalkeeper", DF: "Defender", MF: "Midfielder", FW: "Forward" };

/** Trayectoria (club o selección, años, partidos y goles). */
const CareerTable = ({ rows, iso, countrySlug }) => {
  const { t } = useTranslation();
  return (
    <table>
      <thead><tr><th>{t("standings.club", "Club")}</th><th className="c">{t("coach.period", "Period")}</th><th className="c">{t("standings.col.pld", "P")}</th><th style={{ textAlign: "right" }}>{t("leagueActivity.goals", "Goals")}</th></tr></thead>
      <tbody>
        {[...rows].reverse().map(([club, from, to, apps, goals], i) => {
          const known = findClub(iso, clubSlug(club));
          return (
            <tr key={`${club}-${from}-${i}`}>
              <td style={{ fontWeight: 600 }}>
                {known
                  ? <Link to={`/country/${countrySlug}/club/${clubSlug(known.name)}`} style={{ color: "var(--text)", display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={known.name} size={16} />{club}</Link>
                  : club}
              </td>
              <td className="c"><span className="mn">{from ?? "?"} – {to ?? t("coach.present", "present")}</span></td>
              <td className="c"><span className="mn">{apps ?? "—"}</span></td>
              <td style={{ textAlign: "right" }}><span className="mn">{goals ?? "—"}</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
CareerTable.propTypes = { rows: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired };

/**
 * Ficha de un jugador de un club de liga (`/country/:slug/club/:club/player/:player`):
 * cabecera con su temporada y pestañas (`?tab=`): Resumen (perfil frente a los
 * de su posición en la liga, datos y contrato), Temporada, Partidos,
 * Eventos, Estadísticas, Trayectoria, Traspasos y Multimedia.
 */
const TABS = ["overview", "season", "matches", "highlights", "stats", "career", "transfers", "media"];
const TAB_ICON = { overview: "🏠", season: "📅", matches: "🗓", highlights: "🎬", stats: "📈", career: "🧭", transfers: "🔁", media: "🎬" };
const LeaguePlayerPage = () => {
  const { slug, club: clubParam, player: playerParam } = useParams();
  const { t } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const iso = country?.iso ?? null;
  const apiCountry = useApiCountry(iso);
  const club = iso ? findClub(iso, clubParam) : null;
  const squads = useCountrySquads(club ? iso : null);
  const real = useLeaguePlayers(club ? iso : null).data;
  const { matches, season } = useClubMatches(club ? iso : null, club);
  const league = useLeagueStats(club ? iso : null, club?.league ?? null);
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab") === "events" ? "highlights" : params.get("tab");
  const tab = TABS.includes(tabParam) ? tabParam : TABS[0];
  const clubPath = club ? `/country/${slug}/club/${clubSlug(club.name)}` : `/country/${slug}`;

  const row = club ? (squads.data?.[club.name]?.squad ?? []).map(toPlayer).find((p) => playerSlug(p.name) === playerParam) : null;
  usePageCrumb(row?.name);
  if (!club && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  // Si falla la carga de la plantilla es un error (con "Reintentar"), no "jugador no encontrado".
  if (club && squads.isError) return <div className="wrap"><StatusMessage kind="error" onRetry={() => squads.refetch()} /></div>;
  if (!club || (!squads.isLoading && !row)) return <div className="wrap"><StatusMessage kind="notFound" title={t("player.notFound", "Player not found.")} /></div>;
  if (!row) return <div className="wrap"><StatusMessage kind="loading" /></div>;

  const p = playerProfile({ iso, club: club.name, player: row, real: real?.[clubSlug(club.name)]?.[playerSlug(row.name)], country: country.name });
  const st = seasonStats(row.name, club.name, matches, squads.data);
  const photo = playerPhotoUrl(iso, club.name, row.name);
  const perf = playerPerformance(row.name, club.name, league.players);
  const credit = playerPhotoCredit(iso, club.name, row.name);
  const shirt = identityOf(iso, club.name).kits?.home?.shirt;
  const leaguePlayers = Object.entries(squads.data ?? {}).flatMap(([c, v]) => (v.squad ?? []).map((r) => ({ ...toPlayer(r), club: c })));
  const agent = agentOfPlayer(iso, leaguePlayers, row.name, club.name);

  return (
    <div>
      <PlayerHeader
        iso={iso}
        club={club}
        clubPath={clubPath}
        p={p}
        st={st}
        matches={matches}
        photo={photo}
        credit={credit}
        shirt={shirt}
        posLabel={t(`player.pos.${p.pos}`, POS_LABEL[p.pos] ?? p.pos ?? "—")}
        star={<><FavoriteStar kind="player" refId={`${clubPath}/player/${playerSlug(row.name)}`} to={`${clubPath}/player/${playerSlug(row.name)}`} label={p.name} sub={club.name} club={club.name} iso={iso} /><CompareLink player={`${iso}|${club.name}|${row.name}`} name={p.name} /></>}
      />
      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`}
              onClick={() => setParams(id === TABS[0] ? {} : { tab: id }, { replace: true })}
            >
              {TAB_ICON[id]} {t(`player.tabs.${id}`)}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <>
            <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
            {perf && (
              <ClubProfileStats
                perf={perf}
                leagueName={club.league.name}
                labelPrefix="player.stat"
                title={t("player.perf.title", "Player stats")}
                chartSide="right"
                defaultMode="bar"
                avgLabel={t("player.col.per90", "Per 90'")}
                groupLabels={[t("player.perf.groupAvg", "Position average"), t("player.perf.groupMax", "Position max")]}
                note={t("player.perf.note", { league: club.league.name, n: perf.clubs, pos: t(`player.pos.${p.pos}`, POS_LABEL[p.pos] ?? p.pos ?? ""), defaultValue: "Compared with the {{n}} {{pos}}s of {{league}} with at least 90 minutes" })}
              />
            )}
            </div>
            <div>
            <PlayerProfileCard p={{ ...p, phone: clubContact(iso, club.name).phone }} agent={agent ? { name: agent.name, to: agentPath(iso, agent.id) } : null} />
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("player.contract", "Contract & value")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("standings.club", "Club"), v: <Link to={clubPath} style={{ color: "var(--blue)" }}>{club.name}</Link> },
                  { k: t("pages.club.kCompetition", "Competition"), v: <Link to={`/country/${slug}/league/${club.league.id}`} style={{ color: "var(--blue)" }}>{club.league.name}</Link> },
                  { k: t("player.joined", "Joined"), v: p.joined },
                  { k: t("coach.contractUntil", "Contract until"), v: p.contractUntil },
                  { k: t("player.value", "Market value"), v: formatEuros(p.value), vClassName: "gold" },
                ]} />
              </CardBody>
            </Card>
            </div>
            </div>
          </>
        )}
        {tab === "season" && <PlayerSeasonTab played={st.played} name={row.name} club={club.name} pos={p.pos} iso={iso} clubPath={clubPath} season={season ?? undefined} />}
        {tab === "matches" && <PlayerMatchesTab played={st.played} name={row.name} club={club.name} pos={p.pos} iso={iso} clubPath={clubPath} />}
        {tab === "highlights" && <PlayerHighlightsTab name={row.name} club={club.name} pos={row.pos} played={st.played} perf={perf} clubPath={clubPath} />}
        {tab === "stats" && <PlayerStatsTab st={st} />}
        {tab === "career" && (
          <div className="grid-2 grid-half">
            <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("player.career", "Club career")} />
              <CareerTable rows={p.clubs} iso={iso} countrySlug={slug} />
            </Card>
            </div>
            <div>
            <Card>
              <CardHead title={t("player.national", "National team")} />
              {p.national.length ? <CareerTable rows={p.national} iso={iso} countrySlug={slug} /> : <CardBody><div className="dash-empty">{t("player.noNational", "No senior international caps.")}</div></CardBody>}
            </Card>
            </div>
          </div>
        )}
        {tab === "transfers" && <PlayerTransfersTab rows={playerTransfers({ iso, club: club.name, player: row, clubs: p.clubs, loanFrom: p.loanFrom })} iso={iso} countrySlug={slug} value={p.value} />}
        {tab === "media" && <PlayerMediaTab name={row.name} played={st.played} photo={photo} credit={credit} shirt={shirt} clubPath={clubPath} />}
      </div>
    </div>
  );
};

export default LeaguePlayerPage;
