import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import StatBox from "../../../components/atoms/StatBox";
import InfoList from "../../../components/molecules/InfoList";
import { useCoaches, useAttributeScores, useTacticalAttributes } from "../../coaching/hooks/useCoaching";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName, ageFromDob } from "../../../lib/entityFormat";

const career = [
  { years: "2024 – Now", team: "Cameroon NT 🇨🇲", teamV: "green", role: "Head Coach · Indomitable Lions", right: <span style={{ textAlign: "right", color: "var(--gold)", fontSize: 11 }}>AFCON 2025 →</span> },
  { years: "2020 – 2023", team: "Sint-Truiden VV 🇧🇪", role: "Head Coach · Belgian Pro League" },
  { years: "2017 – 2020", team: "OH Leuven 🇧🇪", role: "Head Coach · Promoted D1B", right: <span style={{ textAlign: "right", color: "var(--green)", fontSize: 11 }}>🏆 D1B</span> },
  { years: "2012 – 2017", team: "Lommel United 🇧🇪", role: "Head Coach" },
  { years: "2008 – 2012", team: "Various 🇧🇪", role: "Assistant / Youth Coach", last: true },
];

const CoachPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // API-first: primer entrenador; fallback al mock (Marc Brys). La carrera sigue
  // mock; los atributos usan puntuaciones reales si existen para ese entrenador.
  const apiCoaches = useCoaches({ page: 1, limit: 100 });
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const apiScores = useAttributeScores({ page: 1, limit: 300 });
  const apiAttrs = useTacticalAttributes({ page: 1, limit: 300 });
  const coach = (apiCoaches.data?.items ?? [])[0];
  const usingApi = Boolean(coach);
  const teamName = usingApi
    ? (apiTeams.data?.items ?? []).find((tm) => tm.id === coach.currentTeamId)?.name
    : null;

  const mockAttributes = [
    { label: t("pages.coach.atTactical"), val: 88 },
    { label: t("pages.coach.atPress"), val: 82 },
    { label: t("pages.coach.atYouth"), val: 79 },
    { label: t("pages.coach.atManagement"), val: 85 },
  ];

  // Atributos desde las puntuaciones reales del entrenador (join con el catálogo).
  const attrName = (id) => (apiAttrs.data?.items ?? []).find((a) => a.id === id)?.displayName ?? id;
  const realScores = usingApi
    ? (apiScores.data?.items ?? [])
        .filter((s) => s.coachId === coach.id)
        .map((s) => ({ id: s.id, label: attrName(s.attributeId), val: s.scoreValue }))
    : [];
  const attributes = realScores.length > 0 ? realScores : mockAttributes;

  const heroName = usingApi ? fullName(coach) : "Marc Brys";
  const dobAge = usingApi && coach.dateOfBirth
    ? `${String(coach.dateOfBirth).slice(0, 10)}${ageFromDob(coach.dateOfBirth) != null ? ` (Age ${ageFromDob(coach.dateOfBirth)})` : ""}`
    : "May 18, 1966";
  const heroMeta = usingApi
    ? [coach.nationality, coach.dateOfBirth ? `Born ${String(coach.dateOfBirth).slice(0, 10)}` : null, coach.licenseType].filter(Boolean).join(" · ")
    : "🇧🇪 Belgian · Born May 18, 1966 · UEFA Pro License";

  const profileRows = usingApi
    ? [
        { k: t("pages.coach.kFullName"), v: fullName(coach) },
        { k: t("pages.coach.kDob"), v: dobAge },
        { k: t("pages.coach.kNationality"), v: coach.nationality || "—" },
        { k: t("pages.coach.kLanguages"), v: (coach.languages ?? []).join(" · ") || "—" },
        { k: t("pages.coach.kLicense"), v: coach.licenseType || "—" },
        { k: t("pages.coach.kContract"), v: coach.contractUntil ? String(coach.contractUntil).slice(0, 10) : "—" },
        { k: t("pages.coach.kAssistant"), v: coach.assistantName || "—" },
        { k: t("sections.teams", "Team"), v: teamName || "—", vClassName: teamName ? "green" : undefined },
      ]
    : [
        { k: t("pages.coach.kFullName"), v: "Marc Brys" },
        { k: t("pages.coach.kDob"), v: "May 18, 1966" },
        { k: t("pages.coach.kNationality"), v: "Belgian 🇧🇪" },
        { k: t("pages.coach.kLanguages"), v: "Dutch · French · English" },
        { k: t("pages.coach.kLicense"), v: "UEFA Pro License" },
        { k: t("pages.coach.kFormation"), v: "4-3-3 / 4-2-3-1" },
        { k: t("pages.coach.kContract"), v: "Until December 2026" },
        { k: t("pages.coach.kAssistant"), v: "Patrick Kluivert 🇳🇱" },
      ];

  return (
  <div>
    <div className="coach-hero">
      <div className="co-inner">
        <div className="co-avatar">🧑‍💼</div>
        <div>
          <div className="co-title">{t("pages.coach.heroTitle")}</div>
          <div className="co-name">{heroName}</div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 6 }}>{heroMeta}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Badge variant="green">{t("pages.coach.bActive")}</Badge><Badge variant="gold">{t("pages.coach.bSince")}</Badge><Badge variant="blue">{t("pages.coach.bUefa")}</Badge>
          </div>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px" }}>{t("pages.coach.winRate")}</div>
          <div style={{ fontFamily: "var(--head)", fontSize: 56, fontWeight: 900, color: "var(--green)", lineHeight: 1 }}>62%</div>
          <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{t("pages.coach.winRateSub")}</div>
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
            <StatBox value="18" label={t("pages.coach.sMatches")} variant="green" />
            <StatBox value="11" label={t("pages.coach.sWins")} variant="gold" />
            <StatBox value="3" label={t("pages.coach.sLosses")} variant="red" />
          </div>
        </div>

        <Card>
          <CardHead title={t("pages.coach.career")} />
          <CardBody>
            {career.map((c, i) => (
              <div className="career-row" key={i} style={c.last ? { border: "none" } : undefined}>
                <div className="cr-years">{c.years}</div>
                <div className={`cr-team ${c.teamV || ""}`}>{c.team}</div>
                <div className="cr-role">{c.role}</div>
                <div>{c.right}</div>
              </div>
            ))}
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
              <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>{t("pages.coach.attributes")}</div>
              {attributes.map((a) => (
                <div key={a.id ?? a.label} style={{ marginBottom: 9, cursor: a.id ? "pointer" : undefined }} onClick={a.id ? () => navigate(`/coach-scores/${a.id}`) : undefined}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                    <span style={{ fontSize: 11, color: "var(--text2)" }}>{a.label}</span>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--green)" }}>{a.val}</span>
                  </div>
                  <div className="prog-bar"><div className="prog-fill" style={{ width: `${a.val}%` }} /></div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  </div>
  );
};

export default CoachPage;
