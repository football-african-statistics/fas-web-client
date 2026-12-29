import PropTypes from "prop-types";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import Icon from "../../../components/atoms/Icon";
import InfoList from "../../../components/molecules/InfoList";
import TabBar from "../../../components/molecules/TabBar";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { formatDayMonthYear } from "../../../lib/dateTime";
import CompetitionStages from "../components/CompetitionStages";
import { GroupCard, MatchRow, TieCard, TeamCrest, TeamLink, MatchMeta } from "../components/IntlParts";
import { useCompetitionByCode } from "../hooks/useCompetitions";
import { intlCompetition, pickEdition, teamKey, teamLabel, teamPath, isPlayed } from "../data/international";
import { clubCrestSrc } from "../../country/data/clubBadge";
import YouTubeGallery from "../../media/components/YouTubeGallery";
import { competitionVideos } from "../../media/data/youtubeVideos";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";

const Stat = ({ label, children }) => (
  <div className="ch-stat">
    <div className="ch-lbl">{label}</div>
    {children}
  </div>
);
Stat.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

/** Escudo del equipo para los mosaicos; sin escudo, el de su federación o el de la CAF. */
const crestSrc = (team, gender) => {
  if (team.iso) return nationalCrestOf(team.iso, gender) ? nationalCrestUrl(team.iso, gender) : nationalBadgeUrl(team.iso);
  return clubCrestSrc(team.clubIso ?? team.country ?? null, team.club ?? team.name);
};

/**
 * Cabecera de la competición (mismo estilo que la de club y selección): logo,
 * nombre y ediciones; equipos, partidos, goles, media y fase; y el campeón (o
 * la próxima ronda si está en juego) a la derecha.
 */
const IntlHeader = ({ comp, edition, title }) => {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const setEdition = (season) => {
    const p = new URLSearchParams(params);
    if (season === comp.editions[0].season) p.delete("ed"); else p.set("ed", String(season));
    p.delete("round");
    setParams(p, { replace: true });
  };
  const roundLabel = (k) => (k ? t(`intlComp.rounds.${k}`, k) : "—");
  return (
    <div className="club-hero ch-hero">
      <div className="ch-inner">
        <div className="ch-id">
          <EntityLogo src={comp.logo} name={comp.short} size={76} />
          <div className="ch-name">{title}</div>
          <div className="ch-league">{comp.organizer} · {comp.kind === "club" ? t("intlComp.clubs", "Clubs") : comp.gender === "women" ? t("intlComp.womenTeams", "Women's national teams") : t("intlComp.nationalTeams", "National teams")}</div>
          {comp.editions.length > 1 && (
            <div role="tablist" aria-label={t("intlComp.edition", "Edition")} style={{ display: "flex", gap: 4, marginTop: 4 }}>
              {comp.editions.map((e) => (
                <button key={e.season} type="button" role="tab" aria-selected={e === edition} onClick={() => setEdition(e.season)} className={`dash-btn ${e === edition ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-xs)", padding: "4px 8px" }}>
                  {e.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ch-stats">
          <Stat label={t("intlComp.teams", "Teams")}><div className="ch-big">{edition.teams.length}</div></Stat>
          <Stat label={t("intlComp.matchesPlayed", "Matches played")}>
            <div className="ch-big">{edition.played}</div>
            <div className="ch-split">{t("intlComp.ofTotal", { total: edition.total, defaultValue: "of {{total}}" })}</div>
          </Stat>
          <Stat label={t("intlComp.goals", "Goals")}><div className="ch-big" style={{ color: "var(--green)" }}>{edition.goals}</div></Stat>
          <Stat label={t("intlComp.goalsPerMatch", "Goals per match")}><div className="ch-big">{edition.played ? (edition.goals / edition.played).toFixed(2) : "—"}</div></Stat>
          <Stat label={t("intlComp.stage", "Stage")}>
            <div className="ch-big" style={{ fontSize: 16 }}>{roundLabel(edition.next ?? edition.current)}</div>
            <div className="ch-split">{edition.next ? t("intlComp.inProgress", "In progress") : t("intlComp.finished", "Finished")}</div>
          </Stat>
          <Stat label={t("intlComp.dates", "Dates")}>
            <div className="ch-big" style={{ fontSize: 14 }}>{formatDayMonthYear(edition.start)}</div>
            <div className="ch-split">{formatDayMonthYear(edition.end)}</div>
          </Stat>
        </div>

        <div className="ch-pitch">
          <div className="ch-lbl">{t("intlComp.champion", "Champion")}</div>
          {edition.champion ? (
            <>
              <TeamCrest team={edition.champion} gender={comp.gender} size={64} />
              <div style={{ marginTop: 6, fontWeight: 900, textAlign: "center", textTransform: "uppercase" }}>
                {teamPath(edition.champion, comp.gender)
                  ? <Link to={teamPath(edition.champion, comp.gender)} style={{ color: "inherit" }}>{teamLabel(edition.champion, i18n.language)}</Link>
                  : teamLabel(edition.champion, i18n.language)}
              </div>
              <div className="ch-split"><Icon name="🏆" size={14} /> {edition.label}</div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 40, lineHeight: 1.2 }}><Icon name="🏆" size={40} /></div>
              <div className="ch-split" style={{ textAlign: "center" }}>
                {comp.code === "wc-qualifiers" ? t("intlComp.qualifiersNoChampion", "Group winners qualify for the World Cup") : t("intlComp.toBeDecided", "To be decided")}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
IntlHeader.propTypes = { comp: PropTypes.object.isRequired, edition: PropTypes.object.isRequired, title: PropTypes.string.isRequired };

/**
 * Ficha de una competición internacional (`/international/:code`): datos
 * reales de ESPN (selecciones y clubes) por edición (`?ed=`), con pestañas
 * (`?tab=`): Resumen, Grupos, Partidos (por ronda, `?round=`), Eliminatorias
 * y Equipos. Cada equipo enlaza con su ficha de selección o de club. Si la
 * API tiene la competición con sus fases, se muestran también en el Resumen.
 */
const InternationalCompetitionPage = ({ code: codeProp, apiCode = null }) => {
  const { code: codeParam } = useParams();
  const code = codeProp ?? codeParam;
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { competition: apiComp, stages } = useCompetitionByCode(apiCode);
  const usingApi = Boolean(apiCode && apiComp) && stages.length > 0;
  const comp = intlCompetition(code);

  if (!comp) {
    return (
      <div className="wrap">
        <StatusMessage kind="notFound" title={t("intlComp.notFound", "Competition not found.")} />
      </div>
    );
  }

  const edition = pickEdition(comp, params.get("ed"));
  const g = comp.gender;
  const title = usingApi ? apiComp.name : `${comp.short} ${edition.label}`;
  const TABS = [
    { id: "overview", label: t("intlComp.tabs.overview", "Overview"), icon: "🏠" },
    ...(edition.groups.length ? [{ id: "groups", label: t("intlComp.tabs.groups", "Groups"), icon: "📊" }] : []),
    { id: "matches", label: t("intlComp.tabs.matches", "Matches"), icon: "📅" },
    ...(edition.knockout.length ? [{ id: "knockout", label: t("intlComp.tabs.knockout", "Knockout"), icon: "🏆" }] : []),
    { id: "teams", label: t("intlComp.tabs.teams", "Teams"), icon: "🛡" },
  ];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview";
  const all = edition.rounds.flatMap((r) => r.matches.map((m) => ({ ...m, roundKey: r.key })));
  const results = all.filter(isPlayed).slice(-8).reverse();
  const upcoming = all.filter((m) => m.status === "NS").slice(0, 8);
  const roundLabel = (k) => t(`intlComp.rounds.${k}`, k);

  // Mejor ataque de la edición
  const scored = new Map();
  for (const m of all.filter(isPlayed)) {
    for (const [s, x] of [[m.home, m.home.score], [m.away, m.away.score]]) {
      const k = teamKey(s);
      scored.set(k, { team: s, goals: (scored.get(k)?.goals ?? 0) + x, pld: (scored.get(k)?.pld ?? 0) + 1 });
    }
  }
  const attack = [...scored.values()].sort((a, b) => b.goals - a.goals || a.pld - b.pld).slice(0, 5);

  const round = edition.rounds.find((r) => r.id === params.get("round")) ?? edition.rounds.find((r) => r.key === (edition.next ?? edition.current)) ?? edition.rounds[0];
  const setRound = (id) => { const p = new URLSearchParams(params); p.set("round", id); setParams(p, { replace: true }); };

  return (
    <div>
      <IntlHeader comp={comp} edition={edition} title={title} />
      <div className="wrap">
        <div style={{ marginBottom: 12 }}></div>
        <TabBar tabs={TABS} active={tab} />

        {tab === "overview" && (
          <div className="ov-grid">
            <div style={{ minWidth: 0, display: "grid", gap: 14 }}>
              {competitionVideos(comp.code).length > 0 && (
                <Card>
                  <CardHead title={`📺 ${t("media.videos", "Videos")}`} />
                  <CardBody><YouTubeGallery videos={competitionVideos(comp.code)} limit={6} /></CardBody>
                </Card>
              )}
              {usingApi && <CompetitionStages stages={stages} />}
              {edition.final && (
                <Card>
                  <CardHead title={`🏆 ${roundLabel("final")}`} />
                  <CardBody>{edition.final.legs.map((m) => <MatchRow key={m.id} match={m} gender={g} meta={<MatchMeta match={m} />} />)}</CardBody>
                </Card>
              )}
              {upcoming.length > 0 && (
                <Card>
                  <CardHead title={`📅 ${t("intlComp.upcoming", "Upcoming matches")}`} />
                  <CardBody>{upcoming.map((m) => <MatchRow key={m.id} match={m} gender={g} meta={roundLabel(m.roundKey)} />)}</CardBody>
                </Card>
              )}
              <Card>
                <CardHead title={`⚽ ${t("intlComp.latestResults", "Latest results")}`} />
                <CardBody>
                  {results.length ? results.map((m) => <MatchRow key={m.id} match={m} gender={g} meta={roundLabel(m.roundKey)} />) : <div className="dash-empty">{t("intlComp.noResults", "No matches played yet.")}</div>}
                </CardBody>
              </Card>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <Card>
                <CardHead title={t("intlComp.competition", "Competition")} />
                <CardBody>
                  <InfoList rows={[
                    { k: t("intlComp.name", "Name"), v: comp.name },
                    { k: t("intlComp.edition", "Edition"), v: edition.label },
                    { k: t("intlComp.organizer", "Organizer"), v: comp.organizer },
                    { k: t("intlComp.format", "Format"), v: edition.rounds.map((r) => roundLabel(r.key)).filter((x, i, a) => a.indexOf(x) === i).join(" → ") },
                    ...(edition.groups.length ? [{ k: t("intlComp.tabs.groups", "Groups"), v: String(edition.groups.length) }] : []),
                    ...(edition.champion ? [{ k: t("intlComp.champion", "Champion"), v: teamLabel(edition.champion, i18n.language), vClassName: "green" }] : []),
                    ...(edition.runnerUp ? [{ k: t("intlComp.runnerUp", "Runner-up"), v: teamLabel(edition.runnerUp, i18n.language) }] : []),
                  ]} />
                </CardBody>
              </Card>
              {attack.length > 0 && (
                <Card>
                  <CardHead title={`🎯 ${t("intlComp.bestAttack", "Best attack")}`} />
                  <CardBody>
                    {attack.map((a, i) => (
                      <div key={teamKey(a.team)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: i < attack.length - 1 ? "1px solid var(--border)" : "none" }}>
                        <span className="mn" style={{ width: 16, color: "var(--text3)" }}>{i + 1}</span>
                        <span style={{ flex: 1, minWidth: 0 }}><TeamLink team={a.team} gender={g} /></span>
                        <span className="mn" style={{ fontWeight: 900, color: "var(--green)" }}>{a.goals}</span>
                        <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", width: 46, textAlign: "right" }}>{t("intlComp.inMatches", { n: a.pld, defaultValue: "in {{n}}" })}</span>
                      </div>
                    ))}
                  </CardBody>
                </Card>
              )}
            </div>
          </div>
        )}

        {tab === "groups" && (
          <div className="grid-3" style={{ alignItems: "start" }}>
            {edition.groups.map((gr) => <GroupCard key={gr.name} group={gr} gender={g} qualify={comp.code === "wc-qualifiers" ? 1 : 2} />)}
          </div>
        )}

        {tab === "matches" && (
          <>
            <div role="tablist" aria-label={t("intlComp.round", "Round")} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {edition.rounds.map((r) => (
                <button key={r.id} type="button" role="tab" aria-selected={r === round} onClick={() => setRound(r.id)} className={`dash-btn ${r === round ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>
                  {roundLabel(r.key)} <span className="mn" style={{ color: "inherit" }}>({r.matches.length})</span>
                </button>
              ))}
            </div>
            <Card>
              <CardHead title={roundLabel(round.key)} />
              <CardBody>{round.matches.map((m) => <MatchRow key={m.id} match={m} gender={g} meta={<MatchMeta match={m} />} />)}</CardBody>
            </Card>
          </>
        )}

        {tab === "knockout" && (
          <div className="ko-bracket">
            {edition.knockout.map((r) => (
              <div key={r.id} className="ko-col">
                <div className="ch-lbl" style={{ textAlign: "center" }}>{roundLabel(r.key)}</div>
                {r.ties.map((tie) => <TieCard key={`${teamKey(tie.a)}-${teamKey(tie.b)}`} tie={tie} gender={g} />)}
              </div>
            ))}
          </div>
        )}

        {tab === "teams" && (
          <CrestGrid>
            {[...edition.teams].sort((a, b) => teamLabel(a, i18n.language).localeCompare(teamLabel(b, i18n.language))).map((team) => {
              const reached = edition.reached.get(teamKey(team));
              return (
                <CrestTile
                  key={teamKey(team)}
                  to={teamPath(team, g) ?? undefined}
                  src={crestSrc(team, g)}
                  name={teamLabel(team, i18n.language)}
                  caption={reached === "champion" ? <><Icon name="🏆" size={13} /> {t("intlComp.champion", "Champion")}</> : roundLabel(reached)}
                />
              );
            })}
          </CrestGrid>
        )}
      </div>
    </div>
  );
};

InternationalCompetitionPage.propTypes = { code: PropTypes.string, apiCode: PropTypes.string };

export default InternationalCompetitionPage;
