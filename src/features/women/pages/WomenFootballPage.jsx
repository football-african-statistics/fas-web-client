import { Link, useSearchParams } from "react-router-dom";
import InfoList from "../../../components/molecules/InfoList";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon, { IconText } from "../../../components/atoms/Icon";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { AFRICA_COUNTRY_LIST, AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { CountryPicker, Flag } from "../../country/components/CountryBrowse";
import PlayerTile from "../../country/components/PlayerTile";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import { teamOf, nationalCrestOf, nationalCrestUrl, nationalBadgeUrl, nationalTeamPerformance } from "../../nationalTeams/data/teams";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import { isAfricanLeagueClub, leaguesFor, isWomenLeague, clubSlug } from "../../country/data/countryLeagues";
import { useNationalSquads } from "../../nationalTeams/hooks/useNationalSquad";
import { playerPhotoByName } from "../../player/data/playerPhotos";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { WOMEN_LEAGUES, womenLeagueLogoUrl, wafconOf, titleYears } from "../data/womenLeagues";

const TABS = ["overview", "leagues", "teams", "champions", "players"];
const TAB_ICON = { overview: "🏠", leagues: "🏆", teams: "🏳️", champions: "🥇", players: "⭐" };
const byName = [...AFRICA_COUNTRY_LIST].sort((a, b) => a.name.localeCompare(b.name));

/** Selecciones femeninas con ficha, por ranking FIFA. */
const WOMEN_TEAMS = AFRICA_COUNTRY_LIST
  .map((c) => ({ c, team: teamOf(c.iso, "women") }))
  .filter((x) => x.team)
  .sort((a, b) => (a.team.ranking.current?.value ?? 999) - (b.team.ranking.current?.value ?? 999));
/** Títulos de la Copa Africana femenina por selección y última campeona. */
const TITLES = WOMEN_TEAMS.map(({ c, team }) => ({ c, years: titleYears(wafconOf(team)?.best) })).filter((x) => x.years.length);
const MOST = [...TITLES].sort((a, b) => b.years.length - a.years.length)[0] ?? null;
const LAST = [...TITLES].sort((a, b) => Math.max(...b.years) - Math.max(...a.years))[0] ?? null;

const Stat = ({ label, children }) => <div className="ch-stat"><div className="ch-lbl">{label}</div>{children}</div>;

/**
 * Fútbol femenino (`/women`): cabecera con las cifras del fútbol femenino
 * africano y pestañas (`?tab=`): Resumen, Ligas (mosaico de las ligas de cada
 * país con su campeona), Selecciones, Campeonas (clubes campeones de liga) y
 * Jugadoras (máximas goleadoras de las selecciones). Datos de Wikipedia:
 * ligas (data/womenLeagues.json), selecciones y convocatorias.
 */
const WomenFootballPage = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  const [iso, setIso] = useCountryFilter();
  const squads = useNationalSquads("women");
  const setTab = (id) => { const p = new URLSearchParams(params); if (id === TABS[0]) p.delete("tab"); else p.set("tab", id); setParams(p, { replace: true }); };

  const leagues = byName.filter((c) => !iso || c.iso === iso).map((c) => ({ c, league: WOMEN_LEAGUES[c.iso] ?? null }));
  const players = (squads.data ?? [])
    .filter((p) => !iso || p.iso === iso)
    .sort((a, b) => (b.goals ?? 0) - (a.goals ?? 0) || (b.caps ?? 0) - (a.caps ?? 0));
  const best = WOMEN_TEAMS[0];
  // Con país elegido (?country=), toda la página es de ese país.
  const teams = iso ? WOMEN_TEAMS.filter(({ c }) => c.iso === iso) : WOMEN_TEAMS;
  const country = iso ? AFRICA_COUNTRIES[iso] ?? null : null;
  const myTeam = iso ? teamOf(iso, "women") : null;
  const myLeague = iso ? WOMEN_LEAGUES[iso] ?? null : null;
  const myWafcon = wafconOf(myTeam);
  const myTitles = titleYears(myWafcon?.best);
  const perf = myTeam ? nationalTeamPerformance(iso, "women", squads.data ?? [], isAfricanLeagueClub) : null;
  // Club campeón dentro de la liga femenina (puede llevar " Women" si se llama como uno masculino).
  const championPath = (c) => {
    const wl = leaguesFor(c.iso)?.leagues.find(isWomenLeague);
    const champ = wl?.teams.find(([n]) => n === wl.champion || n === `${wl.champion} Women`);
    return champ ? `/country/${c.slug}/club/${clubSlug(champ[0])}` : `/country/${c.slug}/league/${c.iso.toLowerCase()}-w1`;
  };
  const leagueTile = ({ c, league }) => (
    <CrestTile
      key={c.iso}
      to={league ? `/country/${c.slug}/league/${c.iso.toLowerCase()}-w1` : undefined}
      src={womenLeagueLogoUrl(c.iso)}
      name={league ? league.name : c.name}
      caption={league ? (league.champion ?? c.name) : t("pages.country.pending")}
      title={[league?.name, league?.sponsorName, c.name, league?.champion && `${t("women.champion", "Champion")}: ${league.champion}`, league?.teamsCount && t("pages.country.clubsCount", { count: league.teamsCount, defaultValue: "{{count}} clubs" })].filter(Boolean).join(" · ")}
      dim={!league}
    />
  );
  const teamTile = ({ c, team }) => (
    <CrestTile
      key={c.iso}
      to={`/national-teams/${c.iso}?gender=women`}
      src={nationalCrestOf(c.iso, "women") ? nationalCrestUrl(c.iso, "women") : nationalBadgeUrl(c.iso)}
      name={c.name}
      caption={team.ranking.current ? `FIFA #${team.ranking.current.value}` : "FIFA —"}
      title={[c.name, team.nickname, team.coach && `${t("nationalTeams.coach", "Head coach")}: ${team.coach}`, wafconOf(team)?.best].filter(Boolean).join(" · ")}
    />
  );
  const playerTile = (p) => {
    const photo = playerPhotoByName(p.name);
    return (
      <PlayerTile
        key={`${p.iso}-${p.name}`}
        p={{ ...p, no: p.no != null ? String(p.no) : null, nat: null }}
        to={`/national-teams/${p.iso}?gender=women&tab=squad`}
        photo={photo?.url ?? null}
        credit={photo?.credit ?? null}
        shirt="#c2185b"
        meta={<><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Flag iso={p.iso} size={14} />{AFRICA_COUNTRIES[p.iso]?.name}</span><span className="gold" style={{ fontWeight: 700 }}>{t("women.goalsShort", { count: p.goals ?? 0, defaultValue: "{{count}} g" })}</span></>}
        sub={[t("women.caps", { count: p.caps ?? 0, defaultValue: "{{count}} caps" }), p.club].filter(Boolean).join(" · ")}
      />
    );
  };

  return (
    <div>
      {country ? (
      <div className="club-hero ch-hero">
        <div className="ch-inner">
          <div className="ch-id">
            <NationalCrest iso={iso} gender="women" size={76} />
            <div className="ch-name">{country.name}</div>
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{t("women.title", "Women's football")}{myTeam?.nickname ? ` · ${myTeam.nickname}` : ""}</div>
            <button type="button" className="dash-btn dash-btn-o" style={{ fontSize: "var(--fs-xs)", padding: "4px 8px" }} onClick={() => setIso("")}>← {t("women.allCountries", "All countries")}</button>
          </div>
          <div className="ch-stats">
            <Stat label={t("women.league", "League")}>
              <div style={{ fontWeight: 800, fontSize: 13 }}>{myLeague?.name ?? t("pages.country.pending")}</div>
              {myLeague?.champion && <div className="ch-split">{t("women.champion", "Champion")}: {myLeague.champion}</div>}
            </Stat>
            <Stat label={t("nationalTeams.rankCurrent", "FIFA ranking")}><div className="ch-big" style={{ color: "var(--green)" }}>{myTeam?.ranking.current ? `#${myTeam.ranking.current.value}` : "—"}</div></Stat>
            <Stat label={t("nationalTeams.rankHighest", "Highest")}><div className="ch-big" style={{ color: "var(--gold)" }}>{myTeam?.ranking.highest ? `#${myTeam.ranking.highest.value}` : "—"}</div></Stat>
            <Stat label={t("women.wafcon", "Africa Cup")}>
              <div className="ch-big">{myWafcon?.appearances?.count ?? 0}</div>
              <div className="ch-split">{myWafcon?.best ?? t("nationalTeams.hero.appearances", "appearances")}</div>
            </Stat>
            <Stat label={t("women.players", "Players called up")}><div className="ch-big">{players.length || "—"}</div></Stat>
            <Stat label={t("women.topScorer", "Top scorer")}>
              <div className="ch-big" style={{ color: "var(--gold)" }}>{players[0]?.goals ?? "—"}</div>
              <div className="ch-split">{players[0]?.name ?? "—"}</div>
            </Stat>
          </div>
          <div className="ch-pitch">
            <div className="ch-lbl">{t("nationalTeams.hero.continentalTitles", "Continental titles")}</div>
            <div className="ch-formation" style={{ fontSize: 34 }}>{myTitles.length}</div>
            <div style={{ fontSize: 18, letterSpacing: 1, textAlign: "center", maxWidth: 190, minHeight: 24 }}>{myTitles.length ? <IconText text={"🏆".repeat(Math.min(myTitles.length, 12))} size={16} /> : "—"}</div>
            <div className="ch-split" style={{ marginTop: 4, textAlign: "center" }}>{myTitles.length ? myTitles.join(", ") : t("nationalTeams.hero.noTitles", "No titles yet")}</div>
          </div>
        </div>
      </div>
      ) : (
      <div className="club-hero ch-hero">
        <div className="ch-inner">
          <div className="ch-id">
            <div style={{ fontSize: 56, lineHeight: 1 }}><Icon name="⚽" size={56} /></div>
            <div className="ch-name">{t("women.title", "Women's football")}</div>
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{t("women.sub2", "African leagues, national teams and players")}</div>
          </div>
          <div className="ch-stats">
            <Stat label={t("women.leaguesTracked", "Leagues")}>
              <div className="ch-big" style={{ color: "var(--green)" }}>{Object.keys(WOMEN_LEAGUES).length}</div>
              <div className="ch-split">{t("women.ofCountries", { count: AFRICA_COUNTRY_LIST.length, defaultValue: "of {{count}} countries" })}</div>
            </Stat>
            <Stat label={t("women.nationalTeams", "National teams")}><div className="ch-big">{WOMEN_TEAMS.length}</div></Stat>
            <Stat label={t("women.players", "Players called up")}><div className="ch-big">{squads.data?.length ?? "—"}</div></Stat>
            <Stat label={t("women.bestRanked", "Best FIFA ranking")}>
              {best ? <div className="ch-big" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><NationalCrest iso={best.c.iso} gender="women" size={28} />#{best.team.ranking.current?.value}</div> : "—"}
              {best && <div className="ch-split">{best.c.name}</div>}
            </Stat>
            <Stat label={t("women.lastChampion", "Last African champion")}>
              {LAST ? <div className="ch-big" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--gold)" }}><NationalCrest iso={LAST.c.iso} gender="women" size={28} />{Math.max(...LAST.years)}</div> : "—"}
              {LAST && <div className="ch-split">{LAST.c.name}</div>}
            </Stat>
            <Stat label={t("women.topScorer", "Top scorer")}>
              <div className="ch-big" style={{ color: "var(--gold)" }}>{players[0]?.goals ?? "—"}</div>
              <div className="ch-split">{players[0]?.name ?? "—"}</div>
            </Stat>
          </div>
          <div className="ch-pitch">
            <div className="ch-lbl">{t("women.mostTitles", "Most African titles")}</div>
            {MOST && <NationalCrest iso={MOST.c.iso} gender="women" size={44} />}
            <div className="ch-formation" style={{ fontSize: 28, margin: "4px 0" }}>{MOST?.years.length ?? 0}</div>
            <div style={{ fontSize: 16, letterSpacing: 1, textAlign: "center", maxWidth: 190 }}><IconText text={"🏆".repeat(Math.min(MOST?.years.length ?? 0, 12))} size={16} /></div>
            <div className="ch-split" style={{ marginTop: 4 }}>{MOST?.c.name}</div>
          </div>
        </div>
      </div>
      )}

      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
          <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab(id)}>
                <IconText text={`${TAB_ICON[id]} ${t(`women.tabs.${id}`)}`} size={15} />
              </button>
            ))}
          </div>
          {<CountryPicker value={iso} onChange={setIso} counts={Object.fromEntries(Object.keys(WOMEN_LEAGUES).map((k) => [k, 1]))} />}
        </div>

        {tab === "overview" && country && (
          <>
            <div className="ov-grid ov-side-left">
              <div style={{ minWidth: 0 }}>
                {perf ? (
                  <ClubProfileStats
                    perf={perf}
                    leagueName=""
                    labelPrefix="nationalTeams.perf.m"
                    title={t("nationalTeams.perf.title", "National team stats")}
                    avgLabel={t("nationalTeams.perf.value", "Value")}
                    groupLabels={[t("nationalTeams.perf.groupAvg", "African average"), t("nationalTeams.perf.groupMax", "African max")]}
                    note={t("nationalTeams.perf.note", { count: perf.clubs, gender: t("nationalTeams.gender.women"), defaultValue: "Compared with the {{count}} African national teams ({{gender}})" })}
                  />
                ) : <div className="dash-empty">{t("nationalTeams.pending", "No public source has this national team's information yet: pending.")}</div>}
              </div>
              <div>
                {myTeam ? (
                  <>
                    <Card style={{ marginBottom: 14 }}>
                      <CardHead title={t("nationalTeams.profile", "Profile")} right={<Link to={`/national-teams/${iso}?gender=women`} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>{t("pages.country.viewWomenTeam", "Women's national team")} →</Link>} />
                      <CardBody>
                        <InfoList rows={[
                          { k: t("nationalTeams.coach", "Head coach"), v: myTeam.coach ?? "—", vClassName: "gold" },
                          { k: t("nationalTeams.captain", "Captain"), v: myTeam.captain ?? "—", vClassName: "green" },
                          { k: t("nationalTeams.association", "Association"), v: myTeam.association ?? "—" },
                          { k: t("nationalTeams.confederation", "Confederation"), v: [myTeam.confederation, myTeam.subConfederation].filter(Boolean).join(" · ") || "—" },
                          { k: t("nationalTeams.stadium", "Home stadium"), v: myTeam.stadium ?? "—" },
                          { k: "FIFA", v: myTeam.fifaCode ?? "—" },
                          { k: t("nationalTeams.mostCaps", "Most caps"), v: myTeam.mostCaps ?? "—" },
                          { k: t("nationalTeams.topScorer", "Top scorer"), v: myTeam.topScorer ?? "—" },
                        ]} />
                      </CardBody>
                    </Card>
                    <Card style={{ marginBottom: 14 }}>
                      <CardHead title={t("nationalTeams.records", "Records")} />
                      <CardBody>
                        <InfoList rows={[
                          { k: t("nationalTeams.firstMatch", "First international"), v: myTeam.firstMatch ?? "—" },
                          { k: t("nationalTeams.biggestWin", "Biggest win"), v: myTeam.biggestWin ?? "—", vClassName: myTeam.biggestWin ? "green" : undefined },
                          { k: t("nationalTeams.biggestDefeat", "Biggest defeat"), v: myTeam.biggestDefeat ?? "—" },
                        ]} />
                      </CardBody>
                    </Card>
                    <Card style={{ marginBottom: 14 }}>
                      <CardHead title={t("nationalTeams.honours", "Tournament record")} />
                      {myTeam.competitions.length ? (
                        <table>
                          <tbody>
                            {myTeam.competitions.map((c) => (
                              <tr key={c.name}>
                                <td style={{ fontWeight: 700, fontSize: 12 }}>{/^Champions/i.test(c.best ?? "") ? <IconText text="🏆 " size={14} /> : ""}{c.name}</td>
                                <td className="c mn">{c.appearances?.count ?? "—"}</td>
                                <td style={{ fontSize: "var(--fs-sm)" }}>{c.best ?? "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : <CardBody><div className="dash-empty">{t("nationalTeams.noHonours", "The source does not list tournament appearances.")}</div></CardBody>}
                    </Card>
                  </>
                ) : <div className="dash-empty">{t("nationalTeams.pending", "No public source has this national team's information yet: pending.")}</div>}
              </div>
            </div>
          </>
        )}
        {tab === "overview" && !country && (
          <>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={`🏳️ ${t("women.topTeams", "Top national teams")}`} right={<Badge variant="green">FIFA</Badge>} />
              <CardBody><CrestGrid>{WOMEN_TEAMS.slice(0, 8).map(teamTile)}</CrestGrid></CardBody>
            </Card>
            <Card>
              <CardHead title={`🏆 ${t("women.leagues", "Top leagues")}`} right={<Badge variant="green">{Object.keys(WOMEN_LEAGUES).length}</Badge>} />
              <CardBody><CrestGrid>{WOMEN_TEAMS.slice(0, 8).filter(({ c }) => WOMEN_LEAGUES[c.iso]).map(({ c }) => leagueTile({ c, league: WOMEN_LEAGUES[c.iso] }))}</CrestGrid></CardBody>
            </Card>
          </>
        )}

        {tab === "leagues" && (
          <Card>
            <CardHead title={`🌍 ${t("women.byCountry", "Women's leagues by country")}`} right={<Badge variant="green">{Object.keys(WOMEN_LEAGUES).length}</Badge>} />
            <CardBody><CrestGrid>{leagues.map(leagueTile)}</CrestGrid></CardBody>
          </Card>
        )}

        {tab === "teams" && (
          <Card>
            <CardHead title={`🏳️ ${t("women.nationalTeams", "National teams")}`} right={<Badge variant="green">{teams.length}</Badge>} />
            <CardBody>{teams.length ? <CrestGrid>{teams.map(teamTile)}</CrestGrid> : <div className="dash-empty">{t("nationalTeams.pending", "No public source has this national team's information yet: pending.")}</div>}</CardBody>
          </Card>
        )}

        {tab === "champions" && (
          <Card>
            <CardHead title={`🥇 ${t("women.champions", "League champions")}`} />
            <CardBody>
              <CrestGrid>
                {leagues.filter(({ league }) => league?.champion).map(({ c, league }) => (
                  <CrestTile key={c.iso} to={championPath(c)} src={womenLeagueLogoUrl(c.iso)} name={league.champion} caption={c.name} title={`${league.champion} · ${league.name}`} />
                ))}
              </CrestGrid>
            </CardBody>
          </Card>
        )}

        {tab === "players" && (
          <Card>
            <CardHead title={`⭐ ${t("women.topScorers", "Top scorers")}`} right={<Badge variant="green">{players.length}</Badge>} />
            <CardBody>
              {squads.isLoading ? <StatusMessage kind="loading" /> : <div className="player-grid">{players.slice(0, 60).map(playerTile)}</div>}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
};

export default WomenFootballPage;
