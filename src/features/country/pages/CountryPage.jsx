import PropTypes from "prop-types";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { flagUrl } from "../../map/data/countryCentroids";
import { useCoaches } from "../../coaching/hooks/useCoaching";
import { useTeams } from "../../teams/hooks/useTeams";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { fullName, yearOf, isWomenGender } from "../../../lib/entityFormat";
import { leaguesFor } from "../data/countryLeagues";
import { LeagueDivisionCards } from "../components/CountryLeagues";
import { isWomenLeague } from "../data/countryLeagues";
import { useCountrySquads } from "../hooks/useCountrySquads";
import { coachPath } from "../../coaching/data/coachProfile";
import { teamOf, competitionOf, federationOf, nationalCrestOf, nationalCrestUrl, titlesOf, GENDERS, AFCON_RE, WORLD_CUP_RE } from "../../nationalTeams/data/teams";
import { academyLogoUrl } from "../../academies/data/academyLogos";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { nationalBadgeUrl } from "../../nationalTeams/data/teams";
import FIFA_REFEREES from "../../directories/data/fifaReferees.json";
import { refereePath } from "../../directories/data/refereeProfile";
import { agentsOf, agentPath } from "../../directories/data/mockAgents";
import squadsSummary from "../data/squadsSummary.json";
import { ACADEMIES, genderOf } from "../../academies/data/academies";
import { PendingCountry } from "../components/CountryBrowse";


/** Tarjetas de divisiones a partir de competiciones reales de la API. */
const DivisionCards = ({ competitions, emptyLabel, t, iso }) => (
  competitions.length === 0 ? <div className="dash-empty">⊘ {emptyLabel}</div> : (
    <CrestGrid>
      {competitions.map((c) => (
        <CrestTile
          key={c.id}
          to={c.competitionType === "LEAGUE" ? `/league/${c.id}` : undefined}
          src={nationalBadgeUrl(iso)}
          name={c.name}
          caption={c.divisionLevel ? t("pages.country.divisionN", { n: c.divisionLevel, defaultValue: "Division {{n}}" }) : c.competitionType}
          dim={!c.isActive}
        />
      ))}
    </CrestGrid>
  )
);

DivisionCards.propTypes = {
  competitions: PropTypes.array.isRequired,
  emptyLabel: PropTypes.string.isRequired,
  t: PropTypes.func.isRequired,
  iso: PropTypes.string,
};

const coaches = [
  { n: 1, name: "Marc Brys", role: "Manager", roleV: "gold", lic: "UEFA Pro", licV: "green", club: "Cameroon NT 🇨🇲", flag: "🇧🇪", since: 2024, hl: true },
  { n: 2, name: "Jean-Paul Akono", role: "Manager", roleV: "blue", lic: "CAF A", licV: "dim", club: "Canon Yaoundé", flag: "🇨🇲", since: 2023 },
  { n: 3, name: "Hamidou Souley", role: "Manager", roleV: "blue", lic: "CAF A", licV: "dim", club: "Coton Sport Garoua", flag: "🇨🇲", since: 2022 },
  { n: 4, name: "Patrick Kluivert", role: "Fitness", roleV: "blue", lic: "UEFA A", licV: "green", club: "Cameroon NT 🇨🇲", flag: "🇳🇱", since: 2024 },
  { n: 5, name: "Albert Ndi", role: "GK Coach", roleV: "red", lic: "CAF B", licV: "dim", club: "AFY Academy", flag: "🇨🇲", since: 2021 },
  { n: 6, name: "Serge Nyeck", role: "Analyst", roleV: "dim", lic: "Pro Cert.", licV: "dim", club: "Canon Yaoundé", flag: "🇨🇲", since: 2023 },
];

const SectionTop = ({ title, subtitle, right }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
    <div>
      <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 800, marginBottom: 2 }}>{title}</div>
      <div style={{ fontSize: 12, color: "var(--text3)" }}>{subtitle}</div>
    </div>
    {right}
  </div>
);

const CountryPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { slug } = useParams();
  const { bySlug, byIso } = useAfricaCountries();

  // País seleccionado desde el mapa (/country/:slug). Sin slug (o desconocido)
  // se mantiene el contenido de demostración de Camerún.
  const country = slug ? bySlug[slug] : null;
  const iso = country ? country.iso ?? Object.keys(byIso).find((k) => byIso[k].slug === slug) : undefined;

  // Competiciones nacionales reales del país (divisiones). Sin ellas se
  // mantienen las tarjetas de demostración.
  const apiCompetitions = useCompetitions({ page: 1, limit: 50, international: false, countryCode: iso });
  const countryComps = iso ? [...(apiCompetitions.data?.items ?? [])].sort((a, b) => a.divisionLevel - b.divisionLevel) : [];
  const usingApiDivisions = countryComps.length > 0;
  const mensComps = countryComps.filter((c) => !isWomenGender(c.gender));
  const womensComps = countryComps.filter((c) => isWomenGender(c.gender));

  // Ligas y equipos reales del país (data/countryLeagues.js) mientras la API no
  // tenga sus competiciones. Sin país seleccionado, la demo es Camerún.
  const leaguesIso = iso ?? (slug ? null : "CM");
  const leagueData = leaguesFor(leaguesIso);
  const menLeagues = (leagueData?.leagues ?? []).filter((l) => !isWomenLeague(l));
  const womenLeagues = (leagueData?.leagues ?? []).filter(isWomenLeague);
  const topLeague = menLeagues.find((l) => l.tier === 1) ?? null;
  const isCameroonDemo = leaguesIso === "CM";
  const leaguesSlug = slug ?? "cameroon";
  const nt = teamOf(leaguesIso, "men");
  const countrySquads = useCountrySquads(leagueData ? leaguesIso : null).data;

  // API-first (best-effort): la API no filtra por país, así que emparejamos
  // entrenadores/árbitros reales por nacionalidad ≈ nombre del país. Si no hay
  // coincidencias (o no hay país seleccionado) se mantienen las tablas mock.
  const apiCoaches = useCoaches({ page: 1, limit: 300 });
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const teamName = (id) => apiTeams.data?.items?.find((tm) => tm.id === id)?.name;

  const matchNat = (nat) => {
    if (!country || !nat) return false;
    const a = nat.toLowerCase();
    const b = country.name.toLowerCase();
    return a.includes(b) || b.includes(a);
  };

  const realCoaches = country ? (apiCoaches.data?.items ?? []).filter((c) => matchNat(c.nationality)) : [];

  // Entrenadores de los clubes de 1.ª división del país (Wikipedia), en el orden de la liga.
  const leagueCoaches = (topLeague?.teams ?? [])
    .map(([name]) => ({ club: name, info: countrySquads?.[name] }))
    .filter((r) => r.info?.coach)
    .map((r, i) => ({
      n: i + 1,
      name: r.info.coach,
      role: r.info.coachRole === "interim" ? t("pages.countryClub.interim", "Interim") : t("pages.countryClub.coach", "Head coach"),
      roleV: r.info.coachRole === "interim" ? "gold" : "blue",
      lic: "—", licV: "dim",
      club: r.club,
      flag: "—",
      since: "—",
      to: coachPath(leaguesIso, r.club),
    }));

  const coachesRows = realCoaches.length > 0
    ? realCoaches.map((c, i) => ({
        n: i + 1,
        name: fullName(c),
        role: "Manager", roleV: i === 0 ? "gold" : "blue",
        lic: c.licenseType || "—", licV: "dim",
        club: teamName(c.currentTeamId) || "—",
        flag: country.flag,
        since: yearOf(c.contractUntil) ?? "—",
        hl: i === 0,
      }))
    : leagueCoaches.length > 0 ? leagueCoaches : isCameroonDemo ? coaches : [];

  // Datos reales del país: lista FIFA de árbitros, academias y recuentos.
  const fifaRefs = FIFA_REFEREES[leaguesIso]?.officials ?? [];
  const countryAcademies = ACADEMIES.filter((a) => a.iso === leaguesIso);
  const summary = squadsSummary[leaguesIso] ?? { clubs: 0, coaches: 0, players: 0 };
  const leagueClubs = menLeagues.reduce((n, l) => n + l.teams.length, 0);

  // Insignias de la cabecera con datos reales de la selección masculina
  // (Wikipedia, nationalTeams.json). Ranking FIFA: primero Wikipedia (fechado y
  // real); el `fifaRanking` de la API solo si Wikipedia no lo tiene, porque en
  // dev son valores de seed (nov. 2026: NG 28 vs 26 real). Sin dato, no hay insignia.
  const ntName = (country?.name ?? (isCameroonDemo ? "Cameroon" : "")).toLowerCase();
  const apiNationalTeam = ntName
    ? (apiTeams.data?.items ?? []).find((tm) => tm.isNationalTeam && !isWomenGender(tm.teamGender) && tm.name?.toLowerCase() === ntName)
    : null;
  const ntAfcon = competitionOf(nt, AFCON_RE);
  const afconTitles = titlesOf(ntAfcon?.best);
  const wcApps = competitionOf(nt, WORLD_CUP_RE)?.appearances?.count ?? 0;
  const fifaRank = nt?.ranking?.current?.value ?? apiNationalTeam?.fifaRanking ?? null;
  const heroBadges = [
    afconTitles > 0
      ? { key: "afcon", variant: "green", label: t("pages.country.bAfconTitles", { count: afconTitles }) }
      : ntAfcon?.appearances?.count > 0
        ? { key: "afcon", variant: "green", label: t("pages.country.bAfconApps", { count: ntAfcon.appearances.count }) }
        : null,
    wcApps > 0 ? { key: "wc", variant: "gold", label: t("pages.country.bWc", { count: wcApps }) } : null,
    fifaRank ? { key: "rank", variant: "blue", label: t("pages.country.bRank", { rank: fifaRank }) } : null,
    countryAcademies.length > 0 ? { key: "acad", variant: "green", label: t("pages.country.bAcademies", { count: countryAcademies.length }) } : null,
  ].filter(Boolean);

  // Tira de cifras: plantillas reales (squadsSummary) y divisiones de
  // countryLeagues antes que los contadores agregados del mapa.
  const stripPlayers = summary.players || country?.players || null;
  const stripDivisions = leagueData?.leagues?.length || country?.divisions || null;
  // Zona de la CAF del país ("UNAF (North Africa)" → "UNAF"), de nationalTeams.json.
  const zoneAcronym = String(nt?.subConfederation ?? "").match(/^[A-Z]{3,}/)?.[0] ?? null;
  const firstMatchYear =Number(String(nt?.firstMatch ?? "").match(/\b(18|19|20)\d\d\b/)?.[0]) || null;

  return (
    <div>
      <div className="country-hero" style={{ background: "var(--bg2)" }}>
        <div className="ch-inner">
          {country ? (
            <img
              className="ch-flag"
              src={flagUrl(country.iso).replace("/flags/", "/flags/320/")}
              alt=""
              style={{ width: 80, height: 56, borderRadius: 8, objectFit: "cover", border: "1px solid var(--border)" }}
            />
          ) : (
            <div className="ch-flag flag-cm" style={{ width: 80, height: 56, borderRadius: 8 }} />
          )}
          <div>
            <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 4 }}>
              {zoneAcronym ? `${zoneAcronym} · CAF` : "CAF"}
            </div>
            <div className="ch-name">{country ? country.name : t("pages.country.title")}</div>
            <div className="ch-sub">
              {isCameroonDemo || !topLeague
                ? t("pages.country.sub")
                : t("pages.country.subLeague", { league: topLeague.name, defaultValue: "Top flight: {{league}}" })}
            </div>
            {heroBadges.length > 0 && (
              <div className="ch-badges">
                {heroBadges.map((b) => <Badge key={b.key} variant={b.variant}>{b.label}</Badge>)}
              </div>
            )}
          </div>
          <div className="ch-iso" aria-hidden="true">{country ? country.iso : "CMR"}</div>
        </div>
      </div>

      <div className="stat-strip">
        <div className="ss-inner">
          <div className="ss-item">
            <div className="ss-val">{topLeague ? topLeague.teams.length : (country ? country.clubs : 16)}</div>
            <div className="ss-lbl">{isCameroonDemo || !topLeague ? t("pages.country.sEliteClubs") : t("pages.country.sTopClubs", "Top-flight clubs")}</div>
          </div>
          <div className="ss-item"><div className="ss-val">{stripPlayers ?? "—"}</div><div className="ss-lbl">{t("pages.country.sPlayers")}</div></div>
          <div className="ss-item"><div className="ss-val gold">{stripDivisions ?? "—"}</div><div className="ss-lbl">{t("pages.country.sDivisions")}</div></div>
          <div className="ss-item"><div className="ss-val blue">{firstMatchYear ?? "—"}</div><div className="ss-lbl">{t("pages.country.sFirstMatch")}</div></div>
          <div className="ss-item"><div className="ss-val">{countryAcademies.length}</div><div className="ss-lbl">{t("pages.country.sAcademies")}</div></div>
        </div>
      </div>

      <div className="wrap">
        {/* Men's leagues */}
        <SectionTop title={t("pages.country.mensTitle")} subtitle={t("pages.country.mensSub")} />
        {usingApiDivisions ? (
          <DivisionCards competitions={mensComps} emptyLabel={t("pages.country.notTracked")} t={t} iso={leaguesIso} />
        ) : leagueData ? (
          <LeagueDivisionCards leagues={menLeagues} countrySlug={leaguesSlug} />
        ) : (
        <div className="div-cards" style={{ marginTop: 0 }}>
          <div className="div-card" onClick={() => navigate("/league")}>
            <div className="div-num">1</div>
            <div className="div-name">MTN Elite One</div>
            <div className="div-clubs">{t("pages.country.clubsTF")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="green">{t("pages.country.active")}</Badge></div>
          </div>
          <div className="div-card">
            <div className="div-num" style={{ color: "var(--blue)" }}>2</div>
            <div className="div-name">Elite Two</div>
            <div className="div-clubs">{t("pages.country.clubs2")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="blue">{t("pages.country.active")}</Badge></div>
          </div>
          <div className="div-card">
            <div className="div-num" style={{ color: "var(--text2)" }}>3</div>
            <div className="div-name">{t("pages.country.regionalDiv3")}</div>
            <div className="div-clubs">{t("pages.country.clubsMG")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="dim">{t("pages.country.partial")}</Badge></div>
          </div>
          <div className="div-card" style={{ border: "1px dashed var(--border)", opacity: 0.6 }}>
            <div className="div-num" style={{ color: "var(--text3)", fontSize: 24 }}>+</div>
            <div className="div-name" style={{ color: "var(--text3)" }}>{t("pages.country.moreDivisions")}</div>
            <div className="div-clubs">{t("pages.country.regionalAmateur")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="dim">{t("pages.country.comingSoon")}</Badge></div>
          </div>
        </div>
        )}

        {/* Women's leagues */}
        <div style={{ marginTop: 24 }}>
          <SectionTop title={t("pages.country.womensTitle")} subtitle={t("pages.country.womensSub", { federation: federationOf(leaguesIso) ?? byIso[leaguesIso]?.name ?? "" })} />
        </div>
        {usingApiDivisions ? (
          <DivisionCards competitions={womensComps} emptyLabel={t("pages.country.notTracked")} t={t} iso={leaguesIso} />
        ) : !isCameroonDemo ? (
          womenLeagues.length ? <LeagueDivisionCards leagues={womenLeagues} countrySlug={leaguesSlug} /> : <DivisionCards competitions={[]} emptyLabel={t("pages.country.womensPending", "Women's league data pending")} t={t} />
        ) : (
        <div className="div-cards" style={{ marginTop: 0 }}>
          <div className="div-card" style={{ borderColor: "rgba(245,200,66,.3)" }}>
            <div className="div-num" style={{ color: "var(--gold)" }}>1</div>
            <div className="div-name">{t("pages.country.womensElite")}</div>
            <div className="div-clubs">{t("pages.country.clubsW1")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="gold">{t("pages.country.active")}</Badge></div>
          </div>
          <div className="div-card">
            <div className="div-num" style={{ color: "var(--text2)" }}>2</div>
            <div className="div-name">{t("pages.country.womensDiv2")}</div>
            <div className="div-clubs">{t("pages.country.regionalGroups")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="dim">{t("pages.country.partial")}</Badge></div>
          </div>
          <div className="div-card" style={{ border: "1px dashed var(--border)", opacity: 0.5 }}>
            <div className="div-num" style={{ color: "var(--text3)", fontSize: 24 }}>+</div>
            <div className="div-name" style={{ color: "var(--text3)" }}>{t("pages.country.youthWomens")}</div>
            <div className="div-clubs">{t("pages.country.youthNT")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="dim">{t("pages.country.soon")}</Badge></div>
          </div>
          <div className="div-card" style={{ cursor: "default", opacity: 0.35, border: "1px dashed var(--border)" }}>
            <div className="div-num" style={{ color: "var(--text3)", fontSize: 20 }}>⊘</div>
            <div className="div-name" style={{ color: "var(--text3)" }}>{t("pages.country.div3w")}</div>
            <div className="div-clubs">{t("pages.country.notTracked")}</div>
            <div style={{ marginTop: 10 }}><Badge variant="dim">{t("pages.country.pending")}</Badge></div>
          </div>
        </div>
        )}

        {/* Academias reales del país */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop title={t("pages.country.acadTitle")} subtitle={t("pages.country.acadSubReal", "Football academies in the country")} right={<Badge variant="green">{countryAcademies.length}</Badge>} />
          {countryAcademies.length === 0 ? <PendingCountry iso={leaguesIso} what={t("browse.academiesWhat", "registered academies")} /> : (
            <CrestGrid>
              {countryAcademies.map((a) => (
                <CrestTile
                  key={a.id}
                  to={`/academies/${a.id}`}
                  src={academyLogoUrl(a.id, a.iso)}
                  name={a.name}
                  caption={a.founded ?? null}
                  title={[a.name, a.city, t(`pages.academies.gender.${genderOf(a)}`), a.ageGroups.map((n) => `U${n}`).join(" ")].filter(Boolean).join(" · ")}
                />
              ))}
            </CrestGrid>
          )}
        </div>

        {/* Selecciones nacionales (Wikipedia, data/nationalTeams.json) en mosaico de escudos */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop title={t("pages.country.ntsTitle", "National teams")} subtitle={federationOf(leaguesIso) ?? undefined} />
          {!nt && !teamOf(leaguesIso, "women") ? <div className="dash-empty">{t("nationalTeams.pending", "No public source has this national team's information yet: pending.")}</div> : (
            <CrestGrid>
              {GENDERS.map((g) => {
                const team = teamOf(leaguesIso, g);
                if (!team) return null;
                return (
                  <CrestTile
                    key={g}
                    to={`/national-teams/${leaguesIso}${g === "women" ? "?gender=women" : ""}`}
                    src={nationalCrestOf(leaguesIso, g) ? nationalCrestUrl(leaguesIso, g) : nationalBadgeUrl(leaguesIso)}
                    name={t(`nationalTeams.gender.${g}`)}
                    caption={team.ranking.current ? `FIFA #${team.ranking.current.value}` : null}
                    title={[
                      team.nickname,
                      team.coach && `${t("pages.country.kHeadCoach")}: ${team.coach}`,
                      team.captain && `${t("pages.country.kCaptain")}: ${team.captain}`,
                      competitionOf(team, AFCON_RE)?.best && `${t("pages.country.kAfconBest", "Africa Cup of Nations")}: ${competitionOf(team, AFCON_RE).best}`,
                      competitionOf(team, WORLD_CUP_RE)?.best && `${t("pages.country.kBestWc")}: ${competitionOf(team, WORLD_CUP_RE).best}`,
                    ].filter(Boolean).join(" · ")}
                  />
                );
              })}
            </CrestGrid>
          )}
        </div>

        {/* Cifras del país */}
        <div style={{ marginTop: 24 }}>
          <Card>
            <CardHead title={t("pages.country.statsTitleReal", "Country figures")} />
            <CardBody>
              <InfoList
                rows={[
                  { k: t("pages.country.kTotalClubs"), v: leagueClubs ? String(leagueClubs) : "—", vClassName: "green" },
                  { k: t("pages.country.kTotalPlayers"), v: summary.players ? t("pages.country.vPlayersReal", { count: summary.players, clubs: summary.clubs, defaultValue: "{{count}} in {{clubs}} club squads" }) : "—" },
                  { k: t("pages.country.kActiveRefs"), v: fifaRefs.length ? t("pages.country.vRefsReal", { count: fifaRefs.length, women: fifaRefs.filter((o) => o[3] === "F").length, defaultValue: "{{count}} FIFA ({{women}} women)" }) : "—" },
                  { k: t("pages.country.kLicCoaches"), v: summary.coaches ? String(summary.coaches) : "—" },
                  { k: t("pages.country.kRegAcademies"), v: countryAcademies.length ? String(countryAcademies.length) : t("pages.country.pending") },
                  { k: t("pages.country.kLicAgents"), v: t("pages.country.pending") },
                ]}
              />
            </CardBody>
          </Card>
        </div>

        {/* Árbitros: lista FIFA de árbitros internacionales del país */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop
            title={t("pages.country.refsTitle")}
            subtitle={t("pages.country.refsSubReal", { year: FIFA_REFEREES[leaguesIso]?.year ?? "", defaultValue: "FIFA list of international match officials {{year}}" })}
            right={<Badge variant="gold">{fifaRefs.length}</Badge>}
          />
          {fifaRefs.length === 0 ? <PendingCountry iso={leaguesIso} what={t("browse.refereesWhat", "referees")} /> : (
            <Card>
              <table>
                <thead><tr><th>{t("pages.country.thName")}</th><th>{t("referees.roles", "Role")}</th><th className="c">{t("referees.since", "International since")}</th><th style={{ textAlign: "right" }}>{t("referees.gender", "Gender")}</th></tr></thead>
                <tbody>
                  {fifaRefs.slice(0, 8).map(([name, roles, since, g]) => (
                    <tr key={`${name}-${roles.join()}`}>
                      <td style={{ fontWeight: 700 }}><Link to={refereePath(leaguesIso, name)} style={{ color: "var(--text)" }}>{name}</Link></td>
                      <td><span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>{roles.map((r) => <Badge key={r} variant={r === "referee" ? "gold" : "blue"}>{t(`referees.role.${r}`)}</Badge>)}</span></td>
                      <td className="c mn">{since ?? "—"}</td>
                      <td style={{ textAlign: "right" }}>{g === "F" ? t("referees.woman", "Woman") : t("referees.man", "Man")}</td>
                    </tr>
                  ))}
                  <tr><td style={{ padding: "8px 10px", fontSize: "var(--fs-sm)" }} colSpan={4}>
                    <Link to={`/referees?country=${leaguesIso}`} style={{ color: "var(--blue)" }}>{t("pages.country.refsViewAll", { count: fifaRefs.length, defaultValue: "View the {{count}} officials →" })}</Link>
                  </td></tr>
                </tbody>
              </table>
            </Card>
          )}
        </div>

        {/* Coaches */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop
            title={t("pages.country.coachesTitle")}
            subtitle={isCameroonDemo && leagueCoaches.length === 0 ? t("pages.country.coachesSub") : t("pages.country.coachesSubReal", "Head coaches of the country's clubs")}
            right={<Badge variant="blue">{coachesRows.length}</Badge>}
          />
          {coachesRows.length === 0 ? <PendingCountry iso={leaguesIso} what={t("browse.coachesWhat", "club coaches")} /> : (
          <Card>
            <table>
              <thead><tr><th>#</th><th>{t("pages.country.thName")}</th><th>{t("pages.country.thRole")}</th><th>{t("pages.country.thLicense")}</th><th>{t("pages.country.thClubNt")}</th><th>{t("pages.country.thNationality")}</th><th className="r">{t("pages.country.thSince")}</th></tr></thead>
              <tbody>
                {coachesRows.map((c) => (
                  <tr key={c.n} className={c.hl ? "hl" : ""} style={{ cursor: "pointer" }} onClick={() => navigate(c.to ?? "/coach")}>
                    <td><span className={`pos ${c.n === 1 ? "g" : ""}`}>{c.n}</span></td>
                    <td><span style={{ fontWeight: 700, cursor: "pointer", color: c.hl ? "var(--gold)" : undefined }}>{c.name}</span></td>
                    <td><Badge variant={c.roleV}>{c.role}</Badge></td>
                    <td><Badge variant={c.licV}>{c.lic}</Badge></td>
                    <td>{c.club}</td>
                    <td>{c.flag}</td>
                    <td className={`mn ${c.hl ? "gold" : ""}`} style={{ textAlign: "right" }}>{c.since}</td>
                  </tr>
                ))}
                <tr><td style={{ padding: "8px 10px", fontSize: "var(--fs-sm)" }} colSpan={7}>
                  <Link to={`/coaches?country=${leaguesIso}`} style={{ color: "var(--blue)" }}>{t("pages.country.coachesViewAll", "View all the country's coaches →")}</Link>
                </td></tr>
              </tbody>
            </table>
          </Card>
          )}
        </div>

        {/* Agentes: sin fuente pública reutilizable → pendiente */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)", marginBottom: 8 }}>
          <SectionTop title={t("pages.country.agentsTitle")} />
          <Card>
            <table>
              <thead><tr><th>{t("browse.name", "Name")}</th><th>{t("agent.agency", "Agency")}</th><th>{t("agent.licence", "FIFA licence")}</th><th className="c">{t("agent.clientsShort", "Players")}</th></tr></thead>
              <tbody>
                {agentsOf(leaguesIso).map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 700 }}><Link to={agentPath(leaguesIso, a.id)} style={{ color: "var(--text)" }}>{a.name}</Link></td>
                    <td>{a.agency}</td>
                    <td><span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{a.licence}</span></td>
                    <td className="c"><span className="mn">{a.clients}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <div style={{ marginTop: 8, display: "flex", gap: 16 }}>
            <Link to={`/agents?country=${leaguesIso}`} style={{ fontSize: 12, color: "var(--blue)" }}>{t("pages.country.agentsDirectory", "Agents directory")} →</Link>
          </div>
        </div>

        <div style={{ marginTop: 8 }}>
          <Link to="/" className="f-link">{t("pages.backToMap")}</Link>
        </div>
      </div>
    </div>
  );
};

export default CountryPage;
