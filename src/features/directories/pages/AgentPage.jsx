import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import PersonHeader from "../../../components/molecules/PersonHeader";
import TabBar from "../../../components/molecules/TabBar";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { COUNTRY_LEAGUES, clubSlug } from "../../country/data/countryLeagues";
import { formatEuros, playerValue } from "../../country/data/clubProfile";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import ClubCrest from "../../country/components/ClubCrest";
import ClubProfileStats from "../../country/components/ClubProfileStats";
import PlayerTile, { Silhouette } from "../../country/components/PlayerTile";
import { Flag } from "../../country/components/CountryBrowse";
import { playerPath } from "../../player/data/playerProfile";
import { playerPhotoUrl, playerPhotoCredit } from "../../player/data/playerPhotos";
import { findAgent, assignClients, agentDeals, agentsOf, agentPath, agentPerformance } from "../data/mockAgents";

const TABS = ["overview", "clients", "deals", "colleagues"];
const TAB_ICON = { overview: "🏠", clients: "👥", deals: "🤝", colleagues: "💼" };

/**
 * Ficha de un agente (`/agents/:iso/:id`), con el mismo diseño que la del
 * jugador: cabecera con su cartera y pestañas (`?tab=`): Resumen (perfil
 * frente a los agentes del país, datos), Clientes (mosaico de jugadores
 * reales de la liga del país con su valor), Operaciones y Colegas. Agentes
 * generados (no hay registro público reutilizable).
 */
const AgentPage = () => {
  const { iso: isoParam, id } = useParams();
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : TABS[0];
  const iso = String(isoParam ?? "").toUpperCase();
  const country = AFRICA_COUNTRIES[iso] ?? null;
  const agent = country ? findAgent(iso, id) : null;
  const squads = useCountrySquads(agent ? iso : null);
  const back = <div style={{ marginBottom: 12 }}><Link to={`/agents${country ? `?country=${iso}` : ""}`} style={{ fontSize: 12, color: "var(--blue)" }}>← {t("directories.agents", "Agents")}</Link></div>;
  if (!agent) return <div className="wrap">{back}<div className="dash-empty">{t("agent.notFound", "Agent not found.")}</div></div>;

  const players = Object.entries(squads.data ?? {}).flatMap(([club, v]) => (v.squad ?? []).map((row) => ({ ...toPlayer(row), club })));
  const byAgent = players.length ? assignClients(iso, players) : {};
  const clients = byAgent[agent.id] ?? [];
  const clubs = (COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([n]) => n));
  const deals = agentDeals(agent, clients, clubs);
  const valueOf = (p) => playerValue(iso, p.club, p);
  const portfolio = clients.reduce((s, p) => s + valueOf(p), 0);
  const top = [...clients].sort((a, b) => valueOf(b) - valueOf(a))[0] ?? null;
  const colleagues = agentsOf(iso).filter((a) => a.id !== agent.id);
  const perf = players.length ? agentPerformance(agent, byAgent, valueOf, clubs) : null;

  return (
    <div>
      <PersonHeader
        photo={<Silhouette shirt="#4a5568" />}
        name={agent.name}
        lines={[agent.agency, <><Flag iso={iso} /> {agent.city}, {country.name}</>]}
        badges={<><Badge variant="gold">{t("agent.fifaLicensed", "FIFA licensed")}</Badge><Badge variant="blue">{agent.licence}</Badge></>}
        stats={[
          { label: t("agent.clients", "Players represented"), value: clients.length || "—", color: "var(--green)" },
          { label: t("agent.portfolio", "Portfolio value"), value: clients.length ? formatEuros(portfolio) : "—", color: "var(--gold)" },
          { label: t("agent.avgValue", "Average value"), value: clients.length ? formatEuros(portfolio / clients.length) : "—" },
          { label: t("agent.deals", "Recent operations"), value: deals.length, color: "var(--blue)" },
          { label: t("agent.licensedSince", "Licensed since"), value: agent.licensedSince, sub: t("agent.experienceShort", { year: agent.experienceSince, defaultValue: "agent since {{year}}" }) },
          { label: t("agent.languages", "Languages"), value: agent.languages.length, sub: agent.languages.map((l) => t(`agent.lang.${l}`, l)).join(", ") },
        ]}
        aside={<>
          <div className="ch-lbl">{t("agent.topClient", "Top client")}</div>
          {top ? (
            <Link to={playerPath(country.slug, top.club, top.name)} style={{ display: "grid", justifyItems: "center", gap: 4, color: "var(--text)" }}>
              <span className="pt-hero-photo" style={{ width: 64, height: 80 }}>
                {playerPhotoUrl(iso, top.club, top.name) ? <img src={playerPhotoUrl(iso, top.club, top.name)} alt="" /> : <Silhouette shirt="#2b6cd4" />}
              </span>
              <span style={{ fontWeight: 800, fontSize: 13 }}>{top.name}</span>
              <span className="gold mn" style={{ fontWeight: 800 }}>{formatEuros(valueOf(top))}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "var(--fs-xs)", color: "var(--text3)" }}><ClubCrest iso={iso} name={top.club} size={12} />{top.club}</span>
            </Link>
          ) : <div className="dash-empty">—</div>}
        </>}
      />
      <div className="wrap">
        {back}
        <TabBar active={tab} tabs={TABS.map((x) => ({ id: x, icon: TAB_ICON[x], label: t(`agent.tabs.${x}`) }))} />

        {tab === "overview" && (
          <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
              {perf ? (
                <ClubProfileStats
                  perf={perf}
                  leagueName=""
                  labelPrefix="agent.perf.m"
                  title={t("agent.perf.title", "Agent stats")}
                  avgLabel={t("nationalTeams.perf.value", "Value")}
                  groupLabels={[t("referee.perf.groupAvg", "Average"), t("referee.perf.groupMax", "Max")]}
                  note={t("agent.perf.note", { count: perf.clubs, country: country.name, defaultValue: "Compared with the {{count}} agents of {{country}}" })}
                />
              ) : <div className="dash-empty">{squads.isLoading ? "Loading…" : "—"}</div>}
            </div>
            <div>
              <Card style={{ marginBottom: 14 }}>
                <CardHead title={t("coach.profile", "Profile")} />
                <CardBody>
                  <InfoList rows={[
                    { k: t("agent.agency", "Agency"), v: agent.agency },
                    { k: t("agent.licence", "FIFA licence"), v: <span className="mn">{agent.licence}</span> },
                    { k: t("agent.licensedSince", "Licensed since"), v: agent.licensedSince },
                    { k: t("agent.experience", "Representing players since"), v: agent.experienceSince },
                    { k: t("agent.base", "Based in"), v: `${agent.city}, ${country.name}` },
                    { k: t("agent.languages", "Languages"), v: agent.languages.map((l) => t(`agent.lang.${l}`, l)).join(", ") },
                    { k: t("agent.specialties", "Specialties"), v: agent.specialties.map((s) => t(`agent.spec.${s}`, s)).join(", ") },
                    { k: t("agent.email", "Email"), v: <span style={{ wordBreak: "break-all" }}>{agent.email}</span> },
                  ]} />
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {tab === "clients" && (
          <Card>
            <CardHead title={t("agent.clients", "Players represented")} right={<Badge variant="green">{clients.length}</Badge>} />
            <CardBody>
              {clients.length ? (
                <div className="player-grid">
                  {[...clients].sort((a, b) => valueOf(b) - valueOf(a)).map((pl) => (
                    <PlayerTile
                      key={`${pl.club}-${pl.name}`}
                      p={pl}
                      to={playerPath(country.slug, pl.club, pl.name)}
                      photo={playerPhotoUrl(iso, pl.club, pl.name)}
                      credit={playerPhotoCredit(iso, pl.club, pl.name)}
                      value={formatEuros(valueOf(pl))}
                      sub={<Link to={`/country/${country.slug}/club/${clubSlug(pl.club)}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--blue)" }}><ClubCrest iso={iso} name={pl.club} size={12} />{pl.club}</Link>}
                    />
                  ))}
                </div>
              ) : <div className="dash-empty">{squads.isLoading ? "Loading…" : t("agent.noClients", "No players from the national league in the portfolio.")}</div>}
            </CardBody>
          </Card>
        )}

        {tab === "deals" && (
          <Card>
            <CardHead title={t("agent.deals", "Recent operations")} right={<Badge variant="blue">{deals.length}</Badge>} />
            <CardBody>
              {deals.length === 0 && <div className="dash-empty">{t("agent.noDeals", "No recent operations.")}</div>}
              {deals.map((d) => (
                <div key={`${d.player.name}-${d.date}`} style={{ display: "grid", gridTemplateColumns: "90px 1fr auto", gap: 10, alignItems: "center", padding: "9px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                  <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{new Date(d.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span>
                    <Link to={playerPath(country.slug, d.player.club, d.player.name)} style={{ color: "var(--text)", fontWeight: 800 }}>{d.player.name}</Link>
                    <span style={{ color: "var(--text2)" }}> · {d.type === "renewal"
                      ? t("agent.renewal", { club: d.to, years: d.years, defaultValue: "Contract renewal with {{club}} ({{years}} years)" })
                      : t("agent.transfer", { from: d.from, to: d.to, defaultValue: "Transfer {{from}} → {{to}}" })}</span>
                  </span>
                  <Badge variant={d.type === "renewal" ? "green" : "gold"}>{t(`agent.dealType.${d.type}`, d.type)}</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {tab === "colleagues" && (
          <Card>
            <CardHead title={t("agent.moreIn", { country: country.name, defaultValue: "More agents in {{country}}" })} right={<Badge variant="green">{colleagues.length}</Badge>} />
            <CardBody>
              <div className="player-grid">
                {colleagues.map((a) => (
                  <PlayerTile
                    key={a.id}
                    p={{ name: a.name, pos: "FIFA", no: null }}
                    to={agentPath(iso, a.id)}
                    shirt="#4a5568"
                    meta={<><span>{a.city}</span><span className="gold">{a.licensedSince}</span></>}
                    sub={a.agency}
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

export default AgentPage;
