import { formatDayMonthYear } from "../../../lib/dateTime";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import PersonHeader from "../../../components/molecules/PersonHeader";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import TabBar from "../../../components/molecules/TabBar";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { clubSlug, findClub } from "../../country/data/countryLeagues";
import { leagueLogoUrl } from "../../country/data/leagueLogos";
import ClubCrest from "../../country/components/ClubCrest";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import PlayerTile, { Silhouette } from "../../country/components/PlayerTile";
import { Flag } from "../../country/components/CountryBrowse";
import FIFA_REFEREES from "../data/fifaReferees.json";
import { findFifaReferee, refereeProfile, refereePerformance, refereePath, displayName } from "../data/refereeProfile";
import { cafMatchesOf, cafCompetitionsOf, refereeBodies } from "../data/refereeBodies";
import RefereeBodies from "../components/RefereeBodies";
import { MatchRow } from "../../competitions/components/IntlParts";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { roundKey } from "../../competitions/data/international";
import { IconText } from "../../../components/atoms/Icon";

const ROLE_VARIANT = { referee: "gold", assistant: "blue", vmo: "green", futsal: "dim", beach: "dim" };
const TABS = ["overview", "matches", "competitions", "colleagues"];
const TAB_ICON = { overview: "🏠", matches: "🗓", competitions: "🏆", colleagues: "👥" };

/**
 * Ficha de un oficial de la lista FIFA (`/referees/fifa/:iso/:slug`), con el
 * mismo diseño que la del jugador: cabecera con su temporada y pestañas
 * (`?tab=`): Resumen (perfil frente a los oficiales africanos de su función,
 * datos), Partidos, Competiciones y Colegas del país. Nombre, funciones,
 * internacional desde y sexo, reales (lista FIFA); el resto, generado.
 */
const FifaRefereePage = () => {
  const { iso: isoParam, slug } = useParams();
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  const iso = String(isoParam ?? "").toUpperCase();
  const country = AFRICA_COUNTRIES[iso] ?? null;
  const ref = country ? findFifaReferee(iso, slug) : null;
  if (!ref) return <div className="wrap"><StatusMessage kind="notFound" title={t("pages.referee.notFound", "Referee not found.")} /></div>;

  const p = refereeProfile(iso, ref);
  const perf = refereePerformance(iso, ref);
  const isRef = p.season.yellow != null;
  const fmt1 = (v) => v.toFixed(1).replace(".", i18n.language === "en" ? "." : ",");
  const team = (name) => {
    const club = findClub(iso, clubSlug(name));
    const inner = <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={name} size={16} />{name}</span>;
    return club ? <Link to={`/country/${country.slug}/club/${clubSlug(club.name)}`} style={{ color: "var(--text)" }}>{inner}</Link> : inner;
  };
  const colleagues = (FIFA_REFEREES[iso]?.officials ?? []).filter(([name]) => name !== ref.name);
  // Designaciones reales de la CAF (ESPN) y su ámbito: FIFA o FIFA + CAF.
  const caf = cafMatchesOf(iso, ref.name);
  const cafComps = cafCompetitionsOf(iso, ref.name);
  const bodies = refereeBodies(iso, ref.name);

  return (
    <div>
      <PersonHeader
        photo={<Silhouette shirt={p.gender === "F" ? "#d4a017" : "#1b1b1b"} />}
        name={p.display}
        star={<FavoriteStar kind="referee" refId={refereePath(iso, ref.name)} to={refereePath(iso, ref.name)} label={p.display} sub={country.name} iso={iso} />}
        lines={[<><Flag iso={iso} /> {country.name}</>, t("referee.subtitle", { year: p.since ?? "—", defaultValue: "FIFA international since {{year}}" })]}
        badges={<>
          <RefereeBodies iso={iso} name={ref.name} />
          {p.roles.map((x) => <Badge key={x} variant={ROLE_VARIANT[x] ?? "dim"}>{t(`referees.role.${x}`)}</Badge>)}
          <Badge variant="dim">{p.gender === "F" ? t("referees.woman", "Woman") : t("referees.man", "Man")}</Badge>
        </>}
        stats={[
          { label: t("referee.matches", "Matches"), value: p.season.matches, color: "var(--green)" },
          { label: t("match.stat.yellow", "Yellow cards"), value: isRef ? p.season.yellow : "—", sub: isRef ? `${fmt1(p.season.yellow / p.season.matches)} / ${t("player.hero.perMatch", "match")}` : null, color: "var(--gold)" },
          { label: t("match.stat.red", "Red cards"), value: isRef ? p.season.red : "—", color: "var(--red)" },
          { label: t("referee.penalties", "Penalties awarded"), value: isRef ? p.season.penalties : "—", color: "var(--blue)" },
          { label: t("referee.years", "Years as international"), value: p.since ? 2026 - p.since : "—", sub: p.since ? t("nationalTeams.since", { year: p.since, defaultValue: "since {{year}}" }) : null },
          { label: t("referees.bodies.cafMatches", "CAF matches"), value: caf.length, sub: cafComps.length ? t("referee.competitionsCount", { count: cafComps.length, defaultValue: "{{count}} competitions" }) : null, color: caf.length ? "var(--green)" : undefined },
        ]}
        aside={<>
          <div className="ch-lbl">{t("referees.bodies.label", "FIFA / CAF")}</div>
          <div className="ch-formation" style={{ fontSize: 26, textAlign: "center" }}>{bodies.join(" · ")}</div>
          <div style={{ fontSize: 38, lineHeight: 1 }}><IconText text={p.roles.includes("vmo") ? "📺" : p.roles[0] === "assistant" ? "🚩" : "🟨🟥"} size={36} /></div>
          <div className="ch-split" style={{ marginTop: 6, textAlign: "center" }}>{t(`referees.bodies.${bodies.includes("CAF") ? "CAF" : "FIFA"}Title`)}</div>
        </>}
      />
      <div className="wrap">
        <TabBar active={tab} tabs={TABS.map((id) => ({ id, icon: TAB_ICON[id], label: t(`referee.tabs.${id}`) }))} />

        {tab === "overview" && (
          <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
              {perf && (
                <ClubProfileStats
                  perf={perf}
                  leagueName=""
                  labelPrefix="referee.perf.m"
                  title={t("referee.perf.title", "Referee stats")}
                  avgLabel={t("nationalTeams.perf.value", "Value")}
                  groupLabels={[t("referee.perf.groupAvg", "Average"), t("referee.perf.groupMax", "Max")]}
                  note={t("referee.perf.note", { count: perf.clubs, role: t(`referees.role.${p.roles[0] ?? "referee"}`), defaultValue: "Compared with the {{count}} African FIFA officials with the same main role ({{role}})" })}
                />
              )}
            </div>
            <div>
              <Card style={{ marginBottom: 14 }}>
                <CardHead title={t("coach.profile", "Profile")} />
                <CardBody>
                  <InfoList rows={[
                    { k: t("browse.name", "Name"), v: p.display },
                    { k: t("browse.country", "Country"), v: <Link to={`/country/${country.slug}`} style={{ color: "var(--blue)" }}>{country.name}</Link> },
                    { k: t("referee.born", "Year of birth"), v: `${p.born} (${t("coach.age", { count: p.age, defaultValue: "{{count}} years old" })})` },
                    { k: t("referees.bodies.label", "FIFA / CAF"), v: <RefereeBodies iso={iso} name={ref.name} /> },
                    { k: t("referees.since", "International since"), v: p.since ?? "—" },
                    { k: t("referee.category", "Category"), v: p.category },
                    { k: t("referees.roles", "Role"), v: p.roles.map((x) => t(`referees.role.${x}`)).join(", ") },
                    { k: t("referee.profession", "Profession"), v: t(`referee.professions.${p.profession}`, p.profession) },
                  ]} />
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {tab === "matches" && caf.length > 0 && (
          <Card style={{ marginBottom: 14 }}>
            <CardHead title={`🌍 ${t("referees.bodies.cafAppointments", "CAF appointments")}`} right={<Badge variant="green">{caf.length}</Badge>} />
            <CardBody>{caf.map(({ comp, edition, match }) => <MatchRow key={match.id} match={match} gender={comp.gender} meta={<Link to={`/international/${comp.code}${edition && edition !== comp.editions[0] ? `?ed=${edition.season}` : ""}`} style={{ color: "inherit" }}>{comp.short} {edition?.label} · {t(`intlComp.rounds.${roundKey(match.round)}`, match.round ?? "")}</Link>} />)}</CardBody>
          </Card>
        )}
        {tab === "matches" && (
          <Card>
            <CardHead title={t("referee.recent", "Latest matches")} right={p.league ? <span style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{p.league.name}</span> : null} />
            {p.recent.length ? (
              <table>
                <thead><tr><th>{t("referee.date", "Date")}</th><th>{t("referee.match", "Match")}</th><th className="c">{t("referee.score", "Score")}</th>{isRef && <th className="r"><IconText text="🟨 / 🟥" size={13} /></th>}</tr></thead>
                <tbody>
                  {p.recent.map((m) => (
                    <tr key={`${m.date}-${m.home}`}>
                      <td className="mn" style={{ fontSize: "var(--fs-sm)" }}>{formatDayMonthYear(m.date)}</td>
                      <td style={{ fontSize: 12 }}>{team(m.home)}<br />{team(m.away)}</td>
                      <td className="c mn" style={{ fontWeight: 800 }}>{m.hs} – {m.as}</td>
                      {isRef && <td style={{ textAlign: "right" }}><span className="mn">{m.yellow} / {m.red}</span></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <CardBody><div className="dash-empty">{t("referee.noRecent", "No recent matches in national competitions.")}</div></CardBody>}
          </Card>
        )}

        {tab === "competitions" && (
          <Card>
            <CardHead title={t("referee.competitions", "Competitions")} right={<Badge variant="blue">{cafComps.length + (p.league ? 1 : 0)}</Badge>} />
            <CardBody>
              <CrestGrid>
                {cafComps.map(({ comp, n }) => (
                  <CrestTile key={comp.code} to={`/international/${comp.code}`} src={comp.logo} name={comp.short} caption={t("referees.bodies.nMatches", { count: n, defaultValue: "{{count}} matches" })} />
                ))}
                {p.league && <CrestTile to={`/country/${country.slug}/league/${p.league.id}`} src={leagueLogoUrl(p.league.id)} name={p.league.name} caption={country.name} />}
              </CrestGrid>
              {!cafComps.length && <div className="ch-split" style={{ marginTop: 10 }}>{t("referees.bodies.noCaf", "No CAF appointments in the competitions FAS follows.")}</div>}
            </CardBody>
          </Card>
        )}

        {tab === "colleagues" && (
          <Card>
            <CardHead title={t("referee.colleagues", { country: country.name, defaultValue: "FIFA officials of {{country}}" })} right={<Badge variant="green">{colleagues.length}</Badge>} />
            <CardBody>
              <div className="player-grid">
                {colleagues.map(([name, roles, since, gender]) => (
                  <PlayerTile
                    key={name}
                    p={{ name: displayName(name), pos: (roles[0] ?? "referee").slice(0, 3).toUpperCase(), no: null }}
                    to={refereePath(iso, name)}
                    shirt={gender === "F" ? "#d4a017" : "#1b1b1b"}
                    meta={<><span>{t(`referees.role.${roles[0] ?? "referee"}`)}</span><span className="gold">{since ?? "—"}</span></>}
                  />
                ))}
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
};

export default FifaRefereePage;
