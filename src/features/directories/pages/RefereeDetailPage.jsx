import PropTypes from "prop-types";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import MediaGallery from "../../media/components/MediaGallery";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import StatBox from "../../../components/atoms/StatBox";
import InfoList from "../../../components/molecules/InfoList";
import PersonHeader from "../../../components/molecules/PersonHeader";
import { Silhouette } from "../../country/components/PlayerTile";
import ContactButton from "../../messaging/components/ContactButton";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { selectReferees, selectCountries } from "../../../app/slices/dataSlice";
import {
  useReferee,
  useRefereeMatchHistory,
  useRefereeEvaluations,
  useRefereeEvaluationSummary,
} from "../../officials/hooks/useOfficials";
import { useFederations } from "../../governance/hooks/useGovernance";
import { fullName, ageFromDob } from "../../../lib/entityFormat";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";
import { formatDayMonthYear, splitDateTime } from "../../../lib/dateTime";
import { refereeEmailFor } from "../utils/refereeEmail";

const fmt1 = (n) => (n === null || n === undefined ? "—" : Number(n).toFixed(1));


/* Certificaciones: la API no las tiene. Datos de ejemplo hasta que el backend las exponga. */
const DEMO_CERTIFICATIONS = [
  { k: "FIFA badge 2026", v: "Verified", variant: "green" },
  { k: "CAF fitness test", v: "Passed", variant: "green" },
  { k: "VAR certification", v: "In progress", variant: "gold" },
];

const CertificationsCard = () => {
  const { t } = useTranslation();
  return (
    <Card style={{ marginTop: 14 }}>
      <CardHead title={t("pages.referee.certifications", "Certifications")} />
      <CardBody>
        <InfoList rows={DEMO_CERTIFICATIONS.map((c) => ({ k: c.k, v: <Badge variant={c.variant}>{c.v}</Badge> }))} />
      </CardBody>
    </Card>
  );
};

/** Barra de una puntuación media (escala 1-10). */
const ScoreBar = ({ label, value }) => (
  <div style={{ marginBottom: 9 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
      <span style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{label}</span>
      <span style={{ fontFamily: "var(--mono)", fontSize: "var(--fs-sm)", color: "var(--green)" }}>{fmt1(value)}</span>
    </div>
    <div className="prog-bar"><div className="prog-fill" style={{ width: `${Math.min(100, (value ?? 0) * 10)}%` }} /></div>
  </div>
);

ScoreBar.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.number };

/* ─────────────── Ficha real (API) ─────────────── */

const ApiRefereeView = ({ referee }) => {
  const { t } = useTranslation();
  const history = useRefereeMatchHistory(referee.id);
  const evaluations = useRefereeEvaluations(referee.id);
  const summary = useRefereeEvaluationSummary(referee.id).data;
  const federations = useFederations({ page: 1, limit: 300 });

  const name = fullName(referee);
  const federation = (federations.data?.items ?? []).find((f) => f.id === referee.federationId);
  const age = ageFromDob(referee.dateOfBirth);
  const matches = [...(history.data ?? [])].sort((a, b) => String(b.kickOff).localeCompare(String(a.kickOff)));
  const evals = [...(evaluations.data ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const profile = [
    { k: t("pages.referee.kFederation", "Federation"), v: federation?.name ?? "—" },
    { k: t("pages.referee.kBadge", "Badge"), v: referee.badgeType || "—", vClassName: "gold" },
    { k: "FIFA", v: referee.isFifaBadge ? t("pages.referee.yes", "Yes") : t("pages.referee.no", "No") },
    { k: t("pages.referee.kDivision", "Division"), v: referee.refereeDivision != null ? `D${referee.refereeDivision}` : "—" },
    { k: t("pages.referee.kNationality", "Nationality"), v: referee.nationality || "—" },
    { k: t("pages.referee.kCity", "City"), v: referee.city || "—" },
    { k: t("pages.referee.kAge", "Age"), v: age != null ? String(age) : "—" },
    { k: t("pages.referee.kStatus", "Status"), v: referee.isActive ? t("pages.referee.active", "Active") : t("pages.referee.inactive", "Inactive"), vClassName: referee.isActive ? "green" : undefined },
  ];

  return (
    <div>
      {/* Misma cabecera que las fichas de árbitro FIFA y de jugador (PersonHeader). */}
      <PersonHeader
        photo={<Silhouette shirt="#1b1b1b" />}
        name={name}
        star={<FavoriteStar kind="referee" refId={referee.id} to={`/referees/${referee.id}`} label={name} sub={federation?.name} />}
        lines={[
          [t("pages.referee.title", "Referee"), federation?.name].filter(Boolean).join(" · "),
          [referee.nationality, referee.city].filter(Boolean).join(" · ") || "—",
        ]}
        badges={<>
          {referee.isFifaBadge && <Badge variant="gold">FIFA</Badge>}
          {referee.badgeType && <Badge variant="blue">{referee.badgeType}</Badge>}
          <Badge variant={referee.isActive ? "green" : "dim"}>{referee.isActive ? t("pages.referee.active", "Active") : t("pages.referee.inactive", "Inactive")}</Badge>
        </>}
        stats={[
          { label: t("pages.referee.sMatches", "Matches"), value: matches.length, color: "var(--green)" },
          { label: t("pages.referee.sEvaluations", "Evaluations"), value: summary?.evaluationsCount ?? evals.length, color: "var(--gold)" },
          { label: t("pages.referee.kDivision", "Division"), value: referee.refereeDivision != null ? `D${referee.refereeDivision}` : "—" },
          { label: t("pages.referee.kAge", "Age"), value: age ?? "—" },
        ]}
        aside={<>
          <div className="ch-lbl">{t("pages.referee.avgRating", "Avg. rating")}</div>
          <div style={{ fontFamily: "var(--head)", fontSize: 56, fontWeight: 900, color: "var(--green)", lineHeight: 1 }}>{fmt1(summary?.avgOverall)}</div>
        </>}
      />

      <div className="wrap">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
          <ContactButton toEmail={refereeEmailFor(name)} toName={name} subject={`Referee enquiry: ${name}`} variant="o" />
        </div>
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.referee.profile", "Profile")} />
              <CardBody><InfoList rows={profile} /></CardBody>
            </Card>
            <div className="stat-grid sg3">
              <StatBox value={String(matches.length)} label={t("pages.referee.sMatches", "Matches")} variant="green" />
              <StatBox value={String(summary?.evaluationsCount ?? evals.length)} label={t("pages.referee.sEvaluations", "Evaluations")} variant="gold" />
              <StatBox value={fmt1(summary?.avgOverall)} label={t("pages.referee.avgRating", "Avg. rating")} variant="white" />
            </div>
            <Card style={{ marginTop: 14 }}>
              <CardHead title={t("pages.referee.evaluations", "Evaluations")} />
              <CardBody>
                <ScoreBar label={t("pages.referee.gameControl", "Game control")} value={summary?.avgGameControl} />
                <ScoreBar label={t("pages.referee.ruleApplication", "Rule application")} value={summary?.avgRuleApplication} />
                <ScoreBar label={t("pages.referee.positioning", "Positioning")} value={summary?.avgPositioning} />
                <ScoreBar label={t("pages.referee.communication", "Communication")} value={summary?.avgCommunication} />
                {evals.length === 0 ? (
                  <div className="dash-empty">{t("pages.referee.noEvaluations", "No evaluations yet.")}</div>
                ) : (
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                    {evals.map((e) => (
                      <div key={e.id} className="info-row">
                        <span className="ik">{String(e.createdAt).slice(0, 10)}{e.reportNotes ? ` · ${e.reportNotes}` : ""}</span>
                        <span className="iv mn">{fmt1(e.overallScore)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
            <CertificationsCard />
          </div>

          <Card>
            <CardHead title={t("pages.referee.matchHistory", "Match history")} right={<Badge variant="green">{matches.length}</Badge>} />
            <div>
              {matches.length === 0 && (
                <div className="dash-empty">
                  {history.isLoading ? t("status.loading", "Loading…") : t("pages.referee.noMatches", "No matches assigned yet.")}
                </div>
              )}
              {matches.map((m, i) => {
                const { date } = splitDateTime(m.kickOff);
                const displayDate = formatDayMonthYear(date);
                const played = m.homeScore !== null && m.homeScore !== undefined;
                return (
                  <Link
                    key={`${m.matchId}-${m.role}`}
                    to={`/match/${m.matchId}`}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 14px", color: "var(--text)", textDecoration: "none", borderBottom: i < matches.length - 1 ? "1px solid var(--border)" : "none" }}
                  >
                    <div>
                      <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{displayDate || "—"} · {m.status}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{m.homeTeam?.name ?? "—"} vs {m.awayTeam?.name ?? "—"}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <Badge variant="gold">{m.role}</Badge>
                      <span style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800 }}>{played ? `${m.homeScore}–${m.awayScore ?? 0}` : "vs"}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
        <div style={{ marginTop: 14 }}>
          <MediaGallery ownerType="REFEREE" ownerId={referee.id} hideWhenEmpty />
        </div>
      </div>
    </div>
  );
};

ApiRefereeView.propTypes = { referee: PropTypes.object.isRequired };

/* ─────────────── Demo (árbitros del store, sin API) ─────────────── */

const DEMO_MATCHES = [
  { date: "May 12", match: "Al Ahly vs Zamalek", role: "REFEREE", score: "2–1" },
  { date: "Apr 28", match: "Wydad AC vs Espérance", role: "REFEREE", score: "1–1" },
  { date: "Apr 14", match: "Mamelodi Sundowns vs TP Mazembe", role: "VAR", score: "3–0" },
  { date: "Mar 30", match: "Egypt vs Ghana", role: "REFEREE", score: "0–0" },
];

const MockRefereeView = ({ referee }) => {
  const { t } = useTranslation();
  const countries = useSelector(selectCountries);
  const country = countries.find((c) => c.id === referee.countryId)?.name;
  return (
    <div>
      <PersonHeader
        photo={<Silhouette shirt="#1b1b1b" />}
        name={referee.name}
        star={<FavoriteStar kind="referee" refId={referee.id} to={`/referees/${referee.id}`} label={referee.name} />}
        lines={[[t("pages.referee.title", "Referee"), referee.org].filter(Boolean).join(" · "), referee.nationality || "—"]}
        badges={<><Badge variant="gold">FIFA</Badge><Badge variant="blue">{referee.org}</Badge><Badge variant="green">{t("pages.referee.active", "Active")}</Badge></>}
        stats={[
          { label: t("pages.referee.sMatches", "Matches"), value: referee.games ?? DEMO_MATCHES.length, color: "var(--green)" },
          { label: t("pages.referee.kNationality", "Nationality"), value: referee.nationality || "—" },
        ]}
        aside={<>
          <div className="ch-lbl">{t("pages.referee.avgRating", "Avg. rating")}</div>
          <div style={{ fontFamily: "var(--head)", fontSize: 56, fontWeight: 900, color: "var(--green)", lineHeight: 1 }}>8.6</div>
        </>}
      />
      <div className="wrap">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
          <ContactButton toEmail={refereeEmailFor(referee.name)} toName={referee.name} subject={`Referee enquiry: ${referee.name}`} variant="o" />
        </div>
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.referee.profile", "Profile")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("pages.referee.kNationality", "Nationality"), v: referee.nationality || "—" },
                  { k: t("pages.referee.kBadge", "Badge"), v: referee.org || "—", vClassName: "gold" },
                  { k: t("pages.referee.kFederation", "Federation"), v: country || "—" },
                  { k: t("pages.referee.kStatus", "Status"), v: t("pages.referee.active", "Active"), vClassName: "green" },
                ]} />
              </CardBody>
            </Card>
            <div className="stat-grid sg3">
              <StatBox value={String(referee.games ?? "—")} label={t("pages.referee.sMatches", "Matches")} variant="green" />
              <StatBox value="118" label={t("pages.referee.sYellow", "Yellow cards")} variant="gold" />
              <StatBox value="6" label={t("pages.referee.sRed", "Red cards")} variant="red" />
            </div>
            <CertificationsCard />
          </div>
          <Card>
            <CardHead title={t("pages.referee.matchHistory", "Match history")} />
            <div>
              {DEMO_MATCHES.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: i < DEMO_MATCHES.length - 1 ? "1px solid var(--border)" : "none" }}>
                  <div>
                    <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{m.date}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{m.match}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Badge variant="gold">{m.role}</Badge>
                    <span style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800 }}>{m.score}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

MockRefereeView.propTypes = { referee: PropTypes.object.isRequired };

/**
 * Ficha pública de un árbitro (`/referees/:id`). API-first: perfil (`referee`),
 * partidos dirigidos (`refereeMatchHistory`) y evaluaciones
 * (`refereeEvaluations` + `refereeEvaluationSummary`). Las certificaciones no
 * existen en la API: se muestran como datos de ejemplo. Si el id es de un
 * árbitro de demostración (store), se muestra su ficha demo.
 */
const RefereeDetailPage = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const referee = useReferee(id);
  const mock = useSelector(selectReferees).find((r) => r.id === id);
  usePageCrumb(referee.data ? fullName(referee.data) : mock?.name);

  if (referee.data) return <ApiRefereeView referee={referee.data} />;
  if (mock) return <MockRefereeView referee={mock} />;
  return (
    <div className="wrap">
      <div className="dash-empty">
        {referee.isLoading ? t("status.loading", "Loading…") : t("pages.referee.notFound", "Referee not found.")}
      </div>
    </div>
  );
};

export default RefereeDetailPage;
