import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";
import { academyLogoUrl } from "../data/academyLogos";
import EntityLogo from "../../../components/atoms/EntityLogo";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import PlayerTile from "../../country/components/PlayerTile";
import ClubCrest from "../../country/components/ClubCrest";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { Flag } from "../../country/components/CountryBrowse";
import { GENDER_VARIANT, genderOf, academyPerformance } from "../data/academies";
import { useAcademies, useAcademy } from "../hooks/useAcademies";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import { academySquads, refereeNamePool } from "../data/mockAcademies";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { FIFA_CODES } from "../../country/data/fifaCodes";

const POSITIONS = ["GK", "DF", "MF", "FW"];
const TABS = ["overview", "squad", "categories", "country"];
const TAB_ICON = { overview: "🏠", squad: "👥", categories: "🎓", country: "🌍" };
const BASE_AGES = [7, 9, 11, 13, 15, 17, 19, 21];
const SHIRT = { M: "#2b6cd4", F: "#c2185b", mixed: "#00a854", unknown: "#5a6a80" };

/**
 * Ficha de una academia real (`/academies/:id`): descripción, país, sede,
 * fundación, fundador, web y sexo de sus jugadores según Wikipedia, y sus
 * divisiones y categorías: competiciones, equipo profesional en la liga del
 * país, categorías por edad y plantilla actual cuando la fuente las publica.
 */
const AcademyDetailPage = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const { data: academy, isLoading } = useAcademy(id);
  const { data: directory } = useAcademies();
  usePageCrumb(academy?.name);
  const countrySquads = useCountrySquads(academy && !academy.squad.length ? academy.iso : null).data;
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];

  if (!academy && isLoading) {
    return <div className="wrap"><div className="dash-empty">{t("status.loading", "Loading…")}</div></div>;
  }

  if (!academy) {
    return (
      <div className="wrap">
        <StatusMessage kind="notFound" title={t("pages.academies.notFound", "Academy not found.")} />
      </div>
    );
  }

  const country = AFRICA_COUNTRIES[academy.iso];
  const g = genderOf(academy);
  const sameCountry = directory.filter(
    (a) => a.iso === academy.iso && a.id !== academy.id,
  );
  // Sin plantilla en la fuente: generada con nombres del país (academySquads).
  const pool = [...Object.values(countrySquads ?? {}).flatMap((c) => (c.squad ?? []).map(toPlayer)), ...refereeNamePool(academy.iso)];
  // Una plantilla por categoría (la real de la fuente, si la hay, en la categoría más alta).
  const teams = academySquads(academy, pool, FIFA_CODES[academy.iso] ?? null);
  const catParam = params.get("cat");
  const selected = teams.find((x) => x.age != null && `U${x.age}` === catParam) ?? null;
  const shown = selected ? [selected] : teams;
  const realWebsite = academy.website && !academy.mock?.includes("website");

  const players = teams.flatMap((x) => x.squad);
  const groupsOf = (list) => [...POSITIONS, null].map((pos) => ({ pos, list: list.filter((x) => (pos ? x.pos === pos : !POSITIONS.includes(x.pos))) })).filter((x) => x.list.length);
  const setCat = (c) => { const q = new URLSearchParams(params); if (c) q.set("cat", c); else q.delete("cat"); setParams(q, { replace: true }); };
  // Categorías habituales más las que tenga la academia (U18, U20, U23…).
  const ALL_AGES = [...new Set([...BASE_AGES, ...academy.ageGroups])].sort((x, y) => x - y);
  // Local reference provides the comparative profile; API-only academies
  // have no local baseline, so the stats card is hidden.
  const perf = academy.localId ? academyPerformance(academy.localId) : null;
  const competitions = (academy.club ? 1 : 0) + academy.leagues.filter((l) => l !== academy.club?.leagueName).length;
  const setTab = (id) => setParams(id === TABS[0] ? {} : { tab: id }, { replace: true });
  const playerTile = (pl) => (
    <PlayerTile
      key={pl.name}
      p={pl}
      shirt={SHIRT[g] ?? SHIRT.M}
      meta={<><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{pl.nat}</span><span>{pl.born ? t("nationalTeams.ageShort", { count: 2026 - pl.born, defaultValue: "{{count}} y" }) : ""}</span></>}
    />
  );

  return (
    <div>
      <div className="club-hero ch-hero">
        <div className="ch-inner">
          <div className="ch-id">
            <EntityLogo src={academy.logoUrl || academyLogoUrl(academy.localId || academy.id, academy.iso)} name={academy.name} size={76} />
            <div className="ch-name">{academy.name}</div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--fs-sm)", color: "var(--text2)" }}>
              <Flag iso={academy.iso} /> {[academy.city, country?.name].filter(Boolean).join(", ")}
            </div>
            <Badge variant={GENDER_VARIANT[g]}>{t(`pages.academies.gender.${g}`)}</Badge>
          </div>
          <div className="ch-stats">
            <div className="ch-stat"><div className="ch-lbl">{t("pages.academies.kFounded")}</div><div className="ch-big">{academy.founded ?? "—"}</div></div>
            <div className="ch-stat">
              <div className="ch-lbl">{t("pages.academies.ageGroups", "Age groups")}</div>
              <div className="ch-big" style={{ color: "var(--blue)" }}>{academy.ageGroups.length || "—"}</div>
              {academy.ageGroups.length > 0 && <div className="ch-split">U{academy.ageGroups[0]} – U{academy.ageGroups.at(-1)}</div>}
            </div>
            <div className="ch-stat"><div className="ch-lbl">{t("pages.countryClub.players", "Players")}</div><div className="ch-big" style={{ color: "var(--green)" }}>{players.length || "—"}</div></div>
            <div className="ch-stat"><div className="ch-lbl">{t("pages.academies.competitions", "Competitions")}</div><div className="ch-big">{competitions || "—"}</div></div>
            <div className="ch-stat">
              <div className="ch-lbl">{t("pages.academies.seniorTeam", "senior team")}</div>
              {academy.club
                ? <Link to={`/country/${country.slug}/club/${academy.club.club}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--gold)", fontWeight: 800 }}><ClubCrest iso={academy.iso} name={academy.club.clubName} size={22} />{academy.club.clubName}</Link>
                : <div className="ch-big">—</div>}
            </div>
            <div className="ch-stat">
              <div className="ch-lbl">{t("pages.academies.inCountry", "Academies in the country")}</div>
              <div className="ch-big">{sameCountry.length + 1}</div>
            </div>
          </div>
          <div className="ch-pitch">
            <div className="ch-lbl">{t("pages.academies.ageGroups", "Age groups")}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginTop: 6 }}>
              {ALL_AGES.map((n) => (
                <span key={n} className="mn" style={{ padding: "6px 0", width: 40, textAlign: "center", borderRadius: 4, fontSize: "var(--fs-sm)", fontWeight: 800, background: academy.ageGroups.includes(n) ? "var(--green-fill)" : "var(--card2)", color: academy.ageGroups.includes(n) ? "#000" : "var(--text3)", border: "1px solid var(--border)" }}>U{n}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {TABS.map((id) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab(id)}>
              {TAB_ICON[id]} {t(`pages.academies.tabs.${id}`)}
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
                  labelPrefix="pages.academies.perf.m"
                  title={t("pages.academies.perf.title", "Academy stats")}
                  avgLabel={t("nationalTeams.perf.value", "Value")}
                  groupLabels={[t("pages.academies.perf.groupAvg", "Academies average"), t("pages.academies.perf.groupMax", "Academies max")]}
                  note={t("pages.academies.perf.note", { count: perf.clubs, defaultValue: "Compared with the {{count}} African academies on FAS" })}
                />
              )}
            </div>
            <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.academies.details", "Academy details")} />
              <CardBody>
                {academy.description && <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6, marginTop: 0 }}>{academy.description}</p>}
                <InfoList rows={[
                  { k: t("browse.country", "Country"), v: country ? <Link to={`/country/${country.slug}`} style={{ color: "var(--blue)" }}>{country.name}</Link> : "—" },
                  { k: t("pages.academies.kBase", "Base"), v: academy.city ?? "—" },
                  { k: t("pages.academies.kFounded"), v: academy.founded ?? "—" },
                  { k: t("pages.academies.kFounder", "Founder / owner"), v: academy.founder ?? "—" },
                  { k: t("pages.academies.kGender", "Players"), v: t(`pages.academies.gender.${g}`) },
                  { k: t("pages.academies.kWebsite"), v: realWebsite ? <a href={`https://${academy.website}`} target="_blank" rel="noreferrer" style={{ color: "var(--blue)" }}>{academy.website}</a> : academy.website ?? "—" },
                ]} />
              </CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.academies.divisionsTitle", "Divisions & age groups")} />
              <CardBody>
                <div className="squad-pos-lbl">{t("pages.academies.competitions", "Competitions")}</div>
                {academy.leagues.length > 0 || academy.club ? (
                  <ul style={{ margin: "6px 0 12px", paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                    {academy.club && (
                      <li>
                        <Link to={`/country/${country.slug}/league/${academy.club.league}`} style={{ color: "var(--blue)" }}>{academy.club.leagueName}</Link>
                        {" · "}{t("pages.academies.seniorTeam", "senior team")}:{" "}
                        <Link to={`/country/${country.slug}/club/${academy.club.club}`} style={{ color: "var(--gold)" }}>{academy.club.clubName}</Link>
                      </li>
                    )}
                    {academy.leagues.filter((l) => l !== academy.club?.leagueName).map((l) => <li key={l}>{l}</li>)}
                  </ul>
                ) : <div className="dash-empty" style={{ margin: "6px 0 12px" }}>{t("pages.academies.noCompetitions", "The source does not list the competitions it plays in.")}</div>}

                <div className="squad-pos-lbl">{t("pages.academies.ageGroups", "Age groups")}</div>
                {academy.ageGroups.length > 0 ? (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0 4px" }}>
                    {academy.ageGroups.map((n) => <Badge key={n} variant="blue">U{n}</Badge>)}
                  </div>
                ) : <div className="dash-empty" style={{ marginTop: 6 }}>{t("pages.academies.noAgeGroups", "The source does not list its age groups.")}</div>}
              </CardBody>
            </Card>
            </div>
          </div>
        )}

        {tab === "squad" && (
          <Card>
            <CardHead title={t("pages.academies.currentSquad", "Current squad")} right={<Badge variant="green">{shown.reduce((n, x) => n + x.squad.length, 0)}</Badge>} />
            <CardBody>
              {teams.some((x) => x.age != null) && (
                <div role="tablist" aria-label={t("pages.academies.ageGroups", "Age groups")} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                  <button type="button" role="tab" aria-selected={!selected} className={`dash-btn ${!selected ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setCat(null)}>
                    {t("pages.academies.all", "All")} ({players.length})
                  </button>
                  {teams.map((x) => (
                    <button key={x.age} type="button" role="tab" aria-selected={selected === x} className={`dash-btn ${selected === x ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setCat(`U${x.age}`)}>
                      U{x.age} ({x.squad.length})
                    </button>
                  ))}
                </div>
              )}
              {players.length === 0 && <div className="dash-empty">{t("pages.academies.noSquad", "Squad pending: the source does not publish the current squad.")}</div>}
              {shown.map((team) => (
                <div key={team.age ?? "all"} style={{ marginBottom: 18 }}>
                  {team.age != null && !selected && <div style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 900, margin: "4px 0 8px" }}>U{team.age} <span className="dim" style={{ fontSize: 12, fontWeight: 600 }}>· {t("pages.academies.playersCount", { count: team.squad.length, defaultValue: "{{count}} players" })}</span></div>}
                  {groupsOf(team.squad).map((grp) => (
                    <div key={grp.pos ?? "other"} style={{ marginBottom: 12 }}>
                      <div className="squad-pos-lbl">{t(`pages.countryClub.pos.${grp.pos ?? "other"}`)}</div>
                      <div className="player-grid">{grp.list.map(playerTile)}</div>
                    </div>
                  ))}
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {tab === "categories" && (
          <Card>
            <CardHead title={t("pages.academies.divisionsTitle", "Divisions & age groups")} />
            <CardBody>
              <CrestGrid>
                {ALL_AGES.map((n) => (
                  <CrestTile
                    key={n}
                    to={academy.ageGroups.includes(n) ? `?tab=squad&cat=U${n}` : undefined}
                    src={academyLogoUrl(academy.localId || academy.id, academy.iso)}
                    name={`U${n}`}
                    caption={academy.ageGroups.includes(n) ? t("pages.academies.playersCount", { count: teams.find((x) => x.age === n)?.squad.length ?? 0, defaultValue: "{{count}} players" }) : t("pages.country.pending")}
                    dim={!academy.ageGroups.includes(n)}
                  />
                ))}
              </CrestGrid>
            </CardBody>
          </Card>
        )}

        {tab === "country" && (
          <Card>
            <CardHead title={t("pages.academies.moreIn", { country: country?.name, defaultValue: "More academies in {{country}}" })} right={<Badge variant="green">{sameCountry.length}</Badge>} />
            <CardBody>
              {sameCountry.length ? (
                <CrestGrid>
                  {sameCountry.map((a) => <CrestTile key={a.id} to={`/academies/${a.id}`} src={a.logoUrl || academyLogoUrl(a.localId || a.id, a.iso)} name={a.name} caption={a.founded ?? a.city ?? null} />)}
                </CrestGrid>
              ) : <div className="dash-empty">{t("pages.academies.noMoreInCountry", "No other academies recorded in this country.")}</div>}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AcademyDetailPage;
