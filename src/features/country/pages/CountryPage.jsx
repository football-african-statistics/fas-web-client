import PropTypes from "prop-types";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { useCoaches } from "../../coaching/hooks/useCoaching";
import { useReferees } from "../../officials/hooks/useOfficials";
import { useTeams } from "../../teams/hooks/useTeams";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { fullName, yearOf, isWomenGender } from "../../../lib/entityFormat";

const DIV_COLORS = ["var(--green)", "var(--blue)", "var(--text2)"];

/** Tarjetas de divisiones a partir de competiciones reales de la API. */
const DivisionCards = ({ competitions, emptyLabel, onOpen, t }) => (
  <div className="div-cards" style={{ marginTop: 0 }}>
    {competitions.length === 0 && (
      <div className="div-card" style={{ cursor: "default", opacity: 0.5, border: "1px dashed var(--border)" }}>
        <div className="div-num" style={{ color: "var(--text3)", fontSize: 20 }}>⊘</div>
        <div className="div-name" style={{ color: "var(--text3)" }}>{emptyLabel}</div>
      </div>
    )}
    {competitions.map((c) => (
      <div
        key={c.id}
        className="div-card"
        onClick={c.competitionType === "LEAGUE" ? () => onOpen(c.id) : undefined}
        style={c.competitionType === "LEAGUE" ? undefined : { cursor: "default" }}
      >
        <div className="div-num" style={{ color: DIV_COLORS[(c.divisionLevel ?? 1) - 1] ?? "var(--text3)" }}>{c.divisionLevel ?? "—"}</div>
        <div className="div-name">{c.name}</div>
        <div className="div-clubs">{c.competitionType}</div>
        <div style={{ marginTop: 10 }}>
          <Badge variant={c.isActive ? "green" : "dim"}>{c.isActive ? t("pages.country.active") : t("pages.country.pending")}</Badge>
        </div>
      </div>
    ))}
  </div>
);

DivisionCards.propTypes = {
  competitions: PropTypes.array.isRequired,
  emptyLabel: PropTypes.string.isRequired,
  onOpen: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
};

const referees = [
  { n: 1, name: "Cédric Nkoulou Nkoulou", fifa: true, level: "Elite", city: "Yaoundé", flag: "🇨🇲", m: 24 },
  { n: 2, name: "Jean-Paul Mbe Mbe", fifa: true, level: "Elite", city: "Douala", flag: "🇨🇲", m: 21 },
  { n: 3, name: "Roger Atanga Manga", fifa: false, level: "Division 1", city: "Bafoussam", flag: "🇨🇲", m: 18 },
  { n: 4, name: "Marcelline Beyala", fifa: true, level: "Elite", city: "Yaoundé", flag: "🇨🇲", m: 16 },
  { n: 5, name: "Alphonse Nkama", fifa: false, level: "Division 1", city: "Garoua", flag: "🇨🇲", m: 15 },
];

const coaches = [
  { n: 1, name: "Marc Brys", role: "Manager", roleV: "gold", lic: "UEFA Pro", licV: "green", club: "Cameroon NT 🇨🇲", flag: "🇧🇪", since: 2024, hl: true },
  { n: 2, name: "Jean-Paul Akono", role: "Manager", roleV: "blue", lic: "CAF A", licV: "dim", club: "Canon Yaoundé", flag: "🇨🇲", since: 2023 },
  { n: 3, name: "Hamidou Souley", role: "Manager", roleV: "blue", lic: "CAF A", licV: "dim", club: "Coton Sport Garoua", flag: "🇨🇲", since: 2022 },
  { n: 4, name: "Patrick Kluivert", role: "Fitness", roleV: "blue", lic: "UEFA A", licV: "green", club: "Cameroon NT 🇨🇲", flag: "🇳🇱", since: 2024 },
  { n: 5, name: "Albert Ndi", role: "GK Coach", roleV: "red", lic: "CAF B", licV: "dim", club: "AFY Academy", flag: "🇨🇲", since: 2021 },
  { n: 6, name: "Serge Nyeck", role: "Analyst", roleV: "dim", lic: "Pro Cert.", licV: "dim", club: "Canon Yaoundé", flag: "🇨🇲", since: 2023 },
];

const agents = [
  { n: 1, name: "Christophe Henrotay", fifa: "FIFA ✓", lic: "FIFA-2019-08841", company: "Henrotay Sports Management", flag: "🇧🇪" },
  { n: 2, name: "Pierre-Alain Baha", fifa: "FIFA ✓", lic: "FIFA-2020-11234", company: "Baha Sport Agency", flag: "🇨🇲" },
  { n: 3, name: "Rodrigue Kamga", fifa: "FIFA ✓", lic: "FIFA-2021-14567", company: "RK Sports International", flag: "🇨🇲" },
  { n: 4, name: "Francine Mballa", fifa: "FIFA ✓", lic: "FIFA-2022-17890", company: "Mballa Athletes Rep.", flag: "🇨🇲" },
  { n: 5, name: "Samuel Eto'o Jr.", fifa: "Pending", lic: "In process", company: "Lions Agency Group", flag: "🇨🇲" },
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

  // API-first (best-effort): la API no filtra por país, así que emparejamos
  // entrenadores/árbitros reales por nacionalidad ≈ nombre del país. Si no hay
  // coincidencias (o no hay país seleccionado) se mantienen las tablas mock.
  const apiCoaches = useCoaches({ page: 1, limit: 300 });
  const apiReferees = useReferees({ page: 1, limit: 300 });
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const teamName = (id) => apiTeams.data?.items?.find((tm) => tm.id === id)?.name;

  const matchNat = (nat) => {
    if (!country || !nat) return false;
    const a = nat.toLowerCase();
    const b = country.name.toLowerCase();
    return a.includes(b) || b.includes(a);
  };

  const realCoaches = country ? (apiCoaches.data?.items ?? []).filter((c) => matchNat(c.nationality)) : [];
  const realReferees = country ? (apiReferees.data?.items ?? []).filter((r) => matchNat(r.nationality)) : [];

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
    : coaches;

  const refereesRows = realReferees.length > 0
    ? realReferees.map((r, i) => ({
        n: i + 1,
        name: fullName(r),
        fifa: r.isFifaBadge,
        level: r.badgeType || "—",
        city: r.city || "—",
        flag: country.flag,
        m: r.refereeDivision != null ? `D${r.refereeDivision}` : "—",
      }))
    : referees;

  return (
    <div>
      <div className="country-hero" style={{ background: "var(--bg2)" }}>
        <div className="ch-inner">
          {country ? (
            <div
              className="ch-flag"
              style={{ width: 80, height: 56, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, background: "rgba(255,255,255,0.04)" }}
              aria-hidden="true"
            >
              {country.flag}
            </div>
          ) : (
            <div className="ch-flag flag-cm" style={{ width: 80, height: 56, borderRadius: 8 }} />
          )}
          <div>
            <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 4 }}>
              {t("pages.country.eyebrow")}
            </div>
            <div className="ch-name">{country ? country.name : t("pages.country.title")}</div>
            <div className="ch-sub">{t("pages.country.sub")}</div>
            <div className="ch-badges">
              <Badge variant="green">{t("pages.country.bAfcon")}</Badge>
              <Badge variant="gold">{t("pages.country.bWc")}</Badge>
              <Badge variant="blue">{t("pages.country.bRank")}</Badge>
              <Badge variant="green">{t("pages.country.bAcademies")}</Badge>
            </div>
          </div>
          <div className="ch-iso">{country ? country.iso : "CMR"}</div>
        </div>
      </div>

      <div className="stat-strip">
        <div className="ss-inner">
          <div className="ss-item"><div className="ss-val">{country ? country.clubs : 16}</div><div className="ss-lbl">{t("pages.country.sEliteClubs")}</div></div>
          <div className="ss-item"><div className="ss-val">{country ? country.players : "420+"}</div><div className="ss-lbl">{t("pages.country.sPlayers")}</div></div>
          <div className="ss-item"><div className="ss-val gold">{country ? country.divisions : 4}</div><div className="ss-lbl">{t("pages.country.sDivisions")}</div></div>
          <div className="ss-item"><div className="ss-val blue">1962</div><div className="ss-lbl">{t("pages.country.sMember")}</div></div>
          <div className="ss-item"><div className="ss-val">28</div><div className="ss-lbl">{t("pages.country.sAcademies")}</div></div>
        </div>
      </div>

      <div className="wrap">
        {/* Men's leagues */}
        <SectionTop title={t("pages.country.mensTitle")} subtitle={t("pages.country.mensSub")} />
        {usingApiDivisions ? (
          <DivisionCards competitions={mensComps} emptyLabel={t("pages.country.notTracked")} onOpen={(id) => navigate(`/league/${id}`)} t={t} />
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
          <SectionTop title={t("pages.country.womensTitle")} subtitle={t("pages.country.womensSub")} />
        </div>
        {usingApiDivisions ? (
          <DivisionCards competitions={womensComps} emptyLabel={t("pages.country.notTracked")} onOpen={(id) => navigate(`/league/${id}`)} t={t} />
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

        {/* National team + country stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 24 }}>
          <Card>
            <CardHead title={t("pages.country.ntTitle")} right={<Badge variant="gold">FIFA #47</Badge>} />
            <CardBody>
              <InfoList
                rows={[
                  { k: t("pages.country.kHeadCoach"), v: "Marc Brys 🇧🇪", vClassName: "gold", vStyle: { cursor: "pointer" }, onClick: () => navigate("/coach") },
                  { k: t("pages.country.kCaptain"), v: "Zambo Anguissa 🇨🇲", vClassName: "green", vStyle: { cursor: "pointer" }, onClick: () => navigate("/player") },
                  { k: t("pages.country.kAfconTitles"), v: "🏆 1984, 1988, 2000, 2002, 2017" },
                  { k: t("pages.country.kHomeStadium"), v: "Stade Paul Biya (60,000)" },
                  { k: t("pages.country.kBestWc"), v: "QF — Italy 1990" },
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHead title={t("pages.country.statsTitle")} />
            <CardBody>
              <InfoList
                rows={[
                  { k: t("pages.country.kTotalClubs"), v: t("pages.country.vTotalClubs"), vClassName: "green" },
                  { k: t("pages.country.kTotalPlayers"), v: t("pages.country.vTotalPlayers") },
                  { k: t("pages.country.kActiveRefs"), v: t("pages.country.vActiveRefs") },
                  { k: t("pages.country.kLicCoaches"), v: t("pages.country.vLicCoaches") },
                  { k: t("pages.country.kRegAcademies"), v: t("pages.country.vRegAcademies") },
                  { k: t("pages.country.kLicAgents"), v: t("pages.country.vLicAgents") },
                ]}
              />
            </CardBody>
          </Card>
        </div>

        {/* Referees */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop
            title={t("pages.country.refsTitle")}
            subtitle={t("pages.country.refsSub")}
            right={<Badge variant="gold">{t("pages.country.refsBadge")}</Badge>}
          />
          <Card>
            <table>
              <thead><tr><th>#</th><th>{t("pages.country.thName")}</th><th>{t("pages.country.thFifaLic")}</th><th>{t("pages.country.thLevel")}</th><th>{t("pages.country.thCity")}</th><th>{t("pages.country.thNationality")}</th><th className="r">{t("pages.country.thMatches")}</th></tr></thead>
              <tbody>
                {refereesRows.map((r) => (
                  <tr key={r.n}>
                    <td><span className={`pos ${r.n === 1 ? "g" : ""}`}>{r.n}</span></td>
                    <td><span style={{ fontWeight: 700, cursor: "pointer" }}>{r.name}</span></td>
                    <td><Badge variant={r.fifa ? "green" : "dim"}>{r.fifa ? "FIFA ✓" : "CAF"}</Badge></td>
                    <td><Badge variant={r.level === "Elite" ? "gold" : "blue"}>{r.level}</Badge></td>
                    <td className="dim">{r.city}</td>
                    <td>{r.flag}</td>
                    <td className="r mn">{r.m}</td>
                  </tr>
                ))}
                <tr><td style={{ padding: "8px 10px", fontSize: 11, color: "var(--text3)" }} colSpan={7}>{t("pages.country.refsMorePre")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("pages.country.refsViewFull")}</span></td></tr>
              </tbody>
            </table>
          </Card>
        </div>

        {/* Academies */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop title={t("pages.country.acadTitle")} subtitle={t("pages.country.acadSub")} right={<Badge variant="green">{t("pages.country.acadBadge")}</Badge>} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
            <Card style={{ cursor: "pointer" }} onClick={() => navigate("/academies")}>
              <CardBody style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>🏟</div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>AFY Academy</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Yaoundé · U8–U19</div>
                <div style={{ marginTop: 8 }}><Badge variant="green">{t("pages.country.featured")}</Badge></div>
              </CardBody>
            </Card>
            <Card style={{ cursor: "pointer" }}>
              <CardBody style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>⚽</div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>Canon Academy</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Yaoundé · U12–U19</div>
                <div style={{ marginTop: 8 }}><Badge variant="green">{t("pages.country.active")}</Badge></div>
              </CardBody>
            </Card>
            <Card style={{ cursor: "pointer" }}>
              <CardBody style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>🦁</div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>Coton Sport Acad.</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Garoua · U10–U19</div>
                <div style={{ marginTop: 8 }}><Badge variant="green">{t("pages.country.active")}</Badge></div>
              </CardBody>
            </Card>
            <Card style={{ cursor: "pointer", background: "var(--card2)", border: "1px dashed var(--border)" }}>
              <CardBody style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>📂</div>
                <div style={{ fontWeight: 700, fontSize: 13, color: "var(--text2)" }}>{t("pages.country.acadMore")}</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{t("pages.country.acadBrowse")}</div>
                <div style={{ marginTop: 8 }}>
                  <button className="btn-explore" onClick={() => navigate("/academies")} style={{ padding: "5px 10px", fontSize: 10, width: "auto" }}>{t("pages.country.viewAll")}</button>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>

        {/* Coaches */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <SectionTop title={t("pages.country.coachesTitle")} subtitle={t("pages.country.coachesSub")} right={<Badge variant="blue">{t("pages.country.coachesBadge")}</Badge>} />
          <Card>
            <table>
              <thead><tr><th>#</th><th>{t("pages.country.thName")}</th><th>{t("pages.country.thRole")}</th><th>{t("pages.country.thLicense")}</th><th>{t("pages.country.thClubNt")}</th><th>{t("pages.country.thNationality")}</th><th className="r">{t("pages.country.thSince")}</th></tr></thead>
              <tbody>
                {coachesRows.map((c) => (
                  <tr key={c.n} className={c.hl ? "hl" : ""} onClick={() => navigate("/coach")}>
                    <td><span className={`pos ${c.n === 1 ? "g" : ""}`}>{c.n}</span></td>
                    <td><span style={{ fontWeight: 700, cursor: "pointer", color: c.hl ? "var(--gold)" : undefined }}>{c.name}</span></td>
                    <td><Badge variant={c.roleV}>{c.role}</Badge></td>
                    <td><Badge variant={c.licV}>{c.lic}</Badge></td>
                    <td>{c.club}</td>
                    <td>{c.flag}</td>
                    <td className={`r mn ${c.hl ? "gold" : ""}`}>{c.since}</td>
                  </tr>
                ))}
                <tr><td style={{ padding: "8px 10px", fontSize: 11, color: "var(--text3)" }} colSpan={7}>{t("pages.country.coachesMorePre")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("pages.country.coachesViewFull")}</span></td></tr>
              </tbody>
            </table>
          </Card>
        </div>

        {/* Agents */}
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)", marginBottom: 8 }}>
          <SectionTop title={t("pages.country.agentsTitle")} subtitle={t("pages.country.agentsSub")} right={<Badge variant="gold">{t("pages.country.agentsBadge")}</Badge>} />
          <Card>
            <table>
              <thead><tr><th>#</th><th>{t("pages.country.thAgentName")}</th><th>{t("pages.country.thFifaLic")}</th><th>{t("pages.country.thLicenceNo")}</th><th>{t("pages.country.thCompany")}</th><th>{t("pages.country.thNationality")}</th></tr></thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.n}>
                    <td><span className={`pos ${a.n === 1 ? "g" : ""}`}>{a.n}</span></td>
                    <td><span style={{ fontWeight: 700, cursor: "pointer" }}>{a.name}</span></td>
                    <td><Badge variant={a.fifa === "FIFA ✓" ? "green" : "dim"}>{a.fifa}</Badge></td>
                    <td><span className={`mn ${a.lic === "In process" ? "dim" : ""}`}>{a.lic}</span></td>
                    <td>{a.company}</td>
                    <td>{a.flag}</td>
                  </tr>
                ))}
                <tr><td style={{ padding: "8px 10px", fontSize: 11, color: "var(--text3)" }} colSpan={6}>{t("pages.country.agentsMorePre")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("pages.country.agentsWith")}</span></td></tr>
              </tbody>
            </table>
          </Card>
        </div>

        <div style={{ marginTop: 8 }}>
          <Link to="/" className="f-link">{t("pages.backToMap")}</Link>
        </div>
      </div>
    </div>
  );
};

export default CountryPage;
