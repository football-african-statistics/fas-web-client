import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { ageFromDob } from "../../../lib/entityFormat";
import { Flag } from "../../country/components/CountryBrowse";
import PlayerTile from "../../country/components/PlayerTile";
import { isAfricanLeagueClub } from "../../country/data/countryLeagues";
import { playerPhotoByName } from "../../player/data/playerPhotos";
import NationalTeamHeader from "../components/NationalTeamHeader";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { teamOf, nationalTeamPerformance } from "../data/teams";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import { useNationalSquad, useNationalSquads } from "../hooks/useNationalSquad";
import IntlParticipation from "../../competitions/components/IntlParticipation";
import { nationalPlayerPath } from "../../abroad/data/abroad";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { participationOf } from "../../competitions/data/international";
import Icon from "../../../components/atoms/Icon";

const POSITIONS = ["GK", "DF", "MF", "FW"];
const TABS = ["overview", "squad", "competitions", "honours", "media"];
const TAB_ICON = { overview: "🏠", squad: "👥", competitions: "🌍", honours: "🏆", media: "🎬" };
const SHIRT = { men: "#2b6cd4", women: "#c2185b" };

/**
 * Ficha de una selección nacional (`/national-teams/:iso`, `?gender=women`):
 * cabecera con su ranking y palmarés y pestañas (`?tab=`): Resumen (datos y
 * récords), Convocatoria (mosaico con foto si el jugador juega en una liga
 * africana con foto libre), Palmarés y Multimedia. Datos de Wikipedia.
 */
const NationalTeamPage = () => {
  const { iso: rawIso } = useParams();
  const [params, setParams] = useSearchParams();
  const { t } = useTranslation();
  const iso = String(rawIso ?? "").toUpperCase();
  const gender = params.get("gender") === "women" ? "women" : "men";
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  const country = AFRICA_COUNTRIES[iso] ?? null;
  const countryLink = country ? <div style={{ marginBottom: 12 }}><Link to={`/country/${country.slug}`} style={{ fontSize: 12, color: "var(--blue)" }}>{country.name} →</Link></div> : null;
  const team = teamOf(iso, gender);
  const squad = useNationalSquad(team ? iso : null, gender);
  const allPlayers = useNationalSquads(team ? gender : null).data;
  const perf = useMemo(() => (team ? nationalTeamPerformance(iso, gender, allPlayers ?? [], isAfricanLeagueClub) : null), [team, iso, gender, allPlayers]);


  if (!country) {
    return <div className="wrap">{countryLink}<StatusMessage kind="notFound" title={t("nationalTeams.notFound", "National team not found.")} /></div>;
  }

  if (!team) {
    return (
      <div>
        <PageHero
          style={{ background: "var(--bg2)" }}
          eyebrow={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Flag iso={iso} /> {country.name}</span>}
          title={t(`nationalTeams.gender.${gender}`)}
        >
          <div role="tablist" style={{ display: "flex", gap: 6, marginTop: 12 }}>
            {["men", "women"].map((g) => (
              <Link key={g} role="tab" aria-selected={gender === g} to={`/national-teams/${iso}${g === "women" ? "?gender=women" : ""}`} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} style={{ textDecoration: "none" }}>
                {t(`nationalTeams.gender.${g}`)}{!teamOf(iso, g) ? ` · ${t("pages.country.pending")}` : ""}
              </Link>
            ))}
          </div>
        </PageHero>
        <div className="wrap">{countryLink}<div className="dash-empty">{t("nationalTeams.pending", "No public source has this national team's information yet: pending.")}</div></div>
      </div>
    );
  }

  const r = team.ranking;
  const players = squad.data?.players ?? [];
  const groups = [...POSITIONS, null].map((pos) => ({ pos, list: players.filter((p) => (pos ? p.pos === pos : !POSITIONS.includes(p.pos))) })).filter((g) => g.list.length);
  const setTab = (id) => {
    const p = new URLSearchParams(params);
    if (id === TABS[0]) p.delete("tab"); else p.set("tab", id);
    setParams(p, { replace: true });
  };

  return (
    <div>
      <NationalTeamHeader
        iso={iso} country={country} gender={gender} team={team} squadSize={players.length}
        star={<FavoriteStar kind="national" refId={`/national-teams/${iso}${gender === "women" ? "?gender=women" : ""}`} to={`/national-teams/${iso}${gender === "women" ? "?gender=women" : ""}`} label={country.name} sub={t(`nationalTeams.gender.${gender}`)} iso={iso} gender={gender} />}
      />

      <div className="wrap">
        {countryLink}
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {TABS.map((id) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab(id)}>
              {TAB_ICON[id]} {t(`nationalTeams.tabs.${id}`)}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
              {perf && (
                <ClubProfileStats
                  perf={perf}
                  leagueName=""
                  labelPrefix="nationalTeams.perf.m"
                  title={t("nationalTeams.perf.title", "National team stats")}
                  avgLabel={t("nationalTeams.perf.value", "Value")}
                  groupLabels={[t("nationalTeams.perf.groupAvg", "African average"), t("nationalTeams.perf.groupMax", "African max")]}
                  note={t("nationalTeams.perf.note", { count: perf.clubs, gender: t(`nationalTeams.gender.${gender}`), defaultValue: "Compared with the {{count}} African national teams ({{gender}})" })}
                />
              )}
            </div>
            <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("nationalTeams.profile", "Profile")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("nationalTeams.coach", "Head coach"), v: team.coach ?? "—", vClassName: "gold" },
                  { k: t("nationalTeams.captain", "Captain"), v: team.captain ?? "—", vClassName: "green" },
                  { k: t("nationalTeams.association", "Association"), v: team.association ?? "—" },
                  { k: t("nationalTeams.confederation", "Confederation"), v: [team.confederation, team.subConfederation].filter(Boolean).join(" · ") || "—" },
                  { k: t("nationalTeams.stadium", "Home stadium"), v: team.stadium ?? "—" },
                  { k: "FIFA", v: team.fifaCode ?? "—" },
                  { k: t("nationalTeams.mostCaps", "Most caps"), v: team.mostCaps ?? "—" },
                  { k: t("nationalTeams.topScorer", "Top scorer"), v: team.topScorer ?? "—" },
                  { k: t("nationalTeams.rankDates", "FIFA ranking (current / highest / lowest)"), v: [r.current, r.highest, r.lowest].map((x) => (x ? `#${x.value}${x.date ? ` (${x.date})` : ""}` : "—")).join(" · ") },
                ]} />
              </CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("nationalTeams.records", "Records")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("nationalTeams.firstMatch", "First international"), v: team.firstMatch ?? "—" },
                  { k: t("nationalTeams.biggestWin", "Biggest win"), v: team.biggestWin ?? "—", vClassName: team.biggestWin ? "green" : undefined },
                  { k: t("nationalTeams.biggestDefeat", "Biggest defeat"), v: team.biggestDefeat ?? "—" },
                ]} />
              </CardBody>
            </Card>
            </div>
          </div>
        )}

        {tab === "squad" && (
          <Card>
            <CardHead title={t("nationalTeams.squad", "Current squad")} right={players.length ? <Badge variant="green">{players.length}</Badge> : null} />
            <CardBody>
              {squad.data?.note && <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)", marginBottom: 8 }}>{squad.data.note}</div>}
              {squad.isLoading && <StatusMessage kind="loading" />}
              {!squad.isLoading && players.length === 0 && <div className="dash-empty">{t("nationalTeams.noSquad", "Squad pending: the source does not publish the current call-up.")}</div>}
              {groups.map((g) => (
                <div key={g.pos ?? "other"} style={{ marginBottom: 14 }}>
                  <div className="squad-pos-lbl">{t(`pages.countryClub.pos.${g.pos ?? "other"}`)}</div>
                  <div className="player-grid">
                    {g.list.map((p) => {
                      const photo = playerPhotoByName(p.name);
                      const age = ageFromDob(p.born);
                      return (
                        <PlayerTile
                          key={p.name}
                          p={{ ...p, no: p.no != null ? String(p.no) : null }}
                          photo={photo?.url ?? null}
                          credit={photo?.credit ?? null}
                          shirt={SHIRT[gender]}
                          meta={<><span>{age != null ? t("nationalTeams.ageShort", { count: age, defaultValue: "{{count}} y" }) : "—"}</span><span className="gold" style={{ fontWeight: 700 }}>{t("nationalTeams.capsGoals", { caps: p.caps ?? 0, goals: p.goals ?? 0, defaultValue: "{{caps}} caps · {{goals}} g" })}</span></>}
                          to={nationalPlayerPath(iso, p.name, gender)}
                          sub={p.club ?? null}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {tab === "competitions" && <IntlParticipation entries={participationOf(iso, { kind: "national", gender })} teamKey={iso} />}

        {tab === "honours" && (
          <Card>
            <CardHead title={t("nationalTeams.honours", "Tournament record")} />
            {team.competitions.length === 0 ? (
              <CardBody><div className="dash-empty">{t("nationalTeams.noHonours", "The source does not list tournament appearances.")}</div></CardBody>
            ) : (
              <table>
                <thead><tr><th>{t("nationalTeams.competition", "Competition")}</th><th className="c">{t("nationalTeams.appearances", "Appearances")}</th><th className="c">{t("nationalTeams.hero.firstLast", "First")}</th><th>{t("nationalTeams.best", "Best result")}</th></tr></thead>
                <tbody>
                  {team.competitions.map((c) => (
                    <tr key={c.name}>
                      <td style={{ fontWeight: 700 }}>{/^Champions|^Winners/i.test(c.best ?? "") ? <Icon name="🏆" size={13} /> : null} {c.name}</td>
                      <td className="c mn">{c.appearances?.count ?? "—"}</td>
                      <td className="c mn">{c.appearances?.first ?? "—"}</td>
                      <td style={{ fontSize: 12 }}>{c.best ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        )}

        {tab === "media" && (
          <Card>
            <CardHead title={`📷 ${t("player.media.photos", "Photos")}`} />
            <CardBody>
              {(() => {
                const shots = players.map((p) => ({ p, photo: playerPhotoByName(p.name) })).filter((x) => x.photo);
                return shots.length ? (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
                    {shots.map(({ p, photo }) => (
                      <figure key={p.name} style={{ margin: 0 }}>
                        <div style={{ aspectRatio: "3/4", borderRadius: 8, overflow: "hidden", border: "1px solid var(--tile-border)" }}>
                          <img src={photo.url} alt={p.name} title={photo.credit ? `${t("player.photoBy", "Photo")}: ${photo.credit}` : undefined} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
                        </div>
                        <figcaption style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{p.name}</figcaption>
                      </figure>
                    ))}
                  </div>
                ) : <div className="dash-empty">{t("pages.countryClub.noPhotos", "No photos yet.")}</div>;
              })()}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
};

export default NationalTeamPage;
