import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import MediaGallery from "../../media/components/MediaGallery";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon from "../../../components/atoms/Icon";
import StatBox from "../../../components/atoms/StatBox";
import InfoList from "../../../components/molecules/InfoList";
import { useCoaches, useAttributeScores, useTacticalAttributes, useCoachHistories } from "../../coaching/hooks/useCoaching";
import { useMatches } from "../../matches/hooks/useMatches";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName, ageFromDob } from "../../../lib/entityFormat";

/** Ficha de entrenador. Solo datos reales del backend (sin perfil demo). */
const CoachPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const apiCoaches = useCoaches({ page: 1, limit: 100 });
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const apiScores = useAttributeScores({ page: 1, limit: 300 });
  const apiAttrs = useTacticalAttributes({ page: 1, limit: 300 });
  const apiHistories = useCoachHistories({ page: 1, limit: 500 });
  const [params] = useSearchParams();
  const coachItems = apiCoaches.data?.items ?? [];
  const wanted = params.get("coach");
  const coach = wanted ? coachItems.find((c) => c.id === wanted) : coachItems[0];

  const apiMatches = useMatches({ page: 1, limit: 200, teamId: coach?.currentTeamId, status: "FINISHED", enabled: Boolean(coach?.currentTeamId) });
  const teamName = coach
    ? (apiTeams.data?.items ?? []).find((tm) => tm.id === coach.currentTeamId)?.name
    : null;

  if (!coach) {
    return (
      <div className="wrap">
        <div className="dash-empty">
          {apiCoaches.isLoading ? t("status.loading", "Loading…") : t("pages.coach.notFound", "Coach not found.")}
        </div>
      </div>
    );
  }

  const attrName = (id) => (apiAttrs.data?.items ?? []).find((a) => a.id === id)?.displayName ?? id;
  const attributes = (apiScores.data?.items ?? [])
    .filter((s) => s.coachId === coach.id)
    .map((s) => ({ id: s.id, label: attrName(s.attributeId), val: s.scoreValue }));

  const teamMatches = coach.currentTeamId
    ? (apiMatches.data?.items ?? []).filter((m) => m.status === "FINISHED" && (m.homeTeamId === coach.currentTeamId || m.awayTeamId === coach.currentTeamId))
    : [];
  const record = teamMatches.reduce((acc, m) => {
    const home = m.homeTeamId === coach.currentTeamId;
    const own = home ? m.homeScore : m.awayScore;
    const other = home ? m.awayScore : m.homeScore;
    if (own > other) acc.w += 1;
    else if (own === other) acc.d += 1;
    else acc.l += 1;
    return acc;
  }, { w: 0, d: 0, l: 0 });
  const winRate = teamMatches.length ? `${Math.round((record.w / teamMatches.length) * 100)}%` : "—";

  const career = (apiHistories.data?.items ?? [])
    .filter((h) => h.coachId === coach.id)
    .sort((a, b) => (b.startYear ?? 0) - (a.startYear ?? 0))
    .map((h, i, arr) => ({
      years: `${h.startYear ?? "?"} – ${h.endYear ?? "Now"}`,
      team: h.teamName,
      role: [h.role, h.countryCode].filter(Boolean).join(" · "),
      right: h.achievementBadge ? <span style={{ textAlign: "right", color: "var(--gold)", fontSize: "var(--fs-sm)" }}><Icon name="🏆" size={13} /> {h.achievementBadge}</span> : null,
      last: i === arr.length - 1,
    }));

  const heroName = fullName(coach);
  const dobAge = coach.dateOfBirth
    ? `${String(coach.dateOfBirth).slice(0, 10)}${ageFromDob(coach.dateOfBirth) != null ? ` (Age ${ageFromDob(coach.dateOfBirth)})` : ""}`
    : "—";
  const heroMeta = [coach.nationality, coach.dateOfBirth ? `Born ${String(coach.dateOfBirth).slice(0, 10)}` : null, coach.licenseType].filter(Boolean).join(" · ");

  const profileRows = [
    { k: t("pages.coach.kFullName"), v: fullName(coach) },
    { k: t("pages.coach.kDob"), v: dobAge },
    { k: t("pages.coach.kNationality"), v: coach.nationality || "—" },
    { k: t("pages.coach.kLanguages"), v: (coach.languages ?? []).join(" · ") || "—" },
    { k: t("pages.coach.kLicense"), v: coach.licenseType || "—" },
    { k: t("pages.coach.kContract"), v: coach.contractUntil ? String(coach.contractUntil).slice(0, 10) : "—" },
    { k: t("pages.coach.kAssistant"), v: coach.assistantName || "—" },
    { k: t("sections.teams", "Team"), v: teamName || "—", vClassName: teamName ? "green" : undefined },
  ];

  return (
    <div>
      <div className="coach-hero">
        <div className="co-inner">
          <div className="co-avatar"><Icon name="🧑‍💼" size={30} /></div>
          <div>
            <div className="co-title">{[t("pages.coach.coachLabel", "Head coach"), teamName].filter(Boolean).join(" · ")}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="co-name">{heroName}</div>
              {coach.id && (
                <FavoriteStar kind="coach" refId={`/coach?coach=${coach.id}`} to={`/coach?coach=${coach.id}`} label={heroName} sub={teamName || undefined} />
              )}
            </div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 6 }}>{heroMeta}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {teamName && <Badge variant="green">{teamName}</Badge>}
              {coach.licenseType && <Badge variant="blue">{coach.licenseType}</Badge>}
            </div>
          </div>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px" }}>{t("pages.coach.winRate")}</div>
            <div style={{ fontFamily: "var(--head)", fontSize: 56, fontWeight: 900, color: "var(--green)", lineHeight: 1 }}>{winRate}</div>
            <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", marginTop: 2 }}>{`${teamMatches.length} ${t("pages.coach.matchesWith", "matches with")} ${teamName ?? "—"}`}</div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.coach.profile")} />
              <CardBody>
                <InfoList rows={profileRows} />
              </CardBody>
            </Card>
            <div className="stat-grid sg3">
              <StatBox value={String(teamMatches.length)} label={t("pages.coach.sMatches")} variant="green" />
              <StatBox value={String(record.w)} label={t("pages.coach.sWins")} variant="gold" />
              <StatBox value={String(record.l)} label={t("pages.coach.sLosses")} variant="red" />
            </div>
          </div>

          <Card>
            <CardHead title={t("pages.coach.career")} />
            <CardBody>
              {career.length === 0 && <div className="dash-empty">{t("pages.coach.noCareer", "No career history recorded yet.")}</div>}
              {career.map((c, i) => (
                <div className="career-row" key={i} style={c.last ? { border: "none" } : undefined}>
                  <div className="cr-years">{c.years}</div>
                  <div className={`cr-team ${c.teamV || ""}`}>{c.team}</div>
                  <div className="cr-role">{c.role}</div>
                  <div>{c.right}</div>
                </div>
              ))}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>{t("pages.coach.attributes")}</div>
                {attributes.length === 0 && <div className="dash-empty">{t("pages.coach.noAttributes", "No attribute scores recorded yet.")}</div>}
                {attributes.map((a) => (
                  <div key={a.id} style={{ marginBottom: 9, cursor: "pointer" }} onClick={() => navigate(`/coach-scores/${a.id}`)}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                      <span style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{a.label}</span>
                      <span style={{ fontFamily: "var(--mono)", fontSize: "var(--fs-sm)", color: "var(--green)" }}>{a.val}</span>
                    </div>
                    <div className="prog-bar"><div className="prog-fill" style={{ width: `${a.val}%` }} /></div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
        <div style={{ marginTop: 14 }}>
          <MediaGallery ownerType="COACH" ownerId={coach.id} hideWhenEmpty />
        </div>
      </div>
    </div>
  );
};

export default CoachPage;
