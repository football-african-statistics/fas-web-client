import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card } from "../../../components/atoms/Card";
import Icon, { IconText } from "../../../components/atoms/Icon";
import PlanCard from "../components/PlanCard";
import { usePlans } from "../../checkout/hooks/useCheckout";

const TierLabel = ({ children, color, icon }) => (
  <div style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800, color: "var(--text3)", letterSpacing: ".6px", textTransform: "uppercase", marginBottom: 12, borderLeft: `3px solid ${color}`, paddingLeft: 10 }}>
    {icon && <span style={{ display: "inline-flex", verticalAlign: "middle", marginRight: 7 }}><Icon name={icon} size={18} /></span>}
    {children}
  </div>
);

const RequirementsBox = ({ title, items, accent = "var(--gold)", style }) => (
  <div style={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 13, lineHeight: 1.5, color: "var(--text2)", marginTop: 10, ...style }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}><Icon name="clipboard-list" size={15} /><span>{title}</span></div>
    {items.map((it, i) => (
      <div key={i} style={{ display: "flex", gap: 6, marginBottom: 3 }}><span style={{ color: accent }}>→</span> {it}</div>
    ))}
  </div>
);

const COMPARISON_ICONS = {
  titleClubs: "building-2",
  rowBetting: "bar-chart-3",
  titleMedia: "tv",
  titleAgents: "handshake",
  titleScouts: "search",
  titleAcademies: "graduation-cap",
  titleReferees: "square",
  titleCoaches: "briefcase",
  rowPkg1: "circle-dot",
  rowPkg2: "circle-dot",
  titleFans: "users",
};

const MembershipPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const m = (k) => t(`p5.mb.${k}`);

  /* Planes reales del backend, indexados por code para inyectar el planId al
     checkout sin reescribir esta landing (que es marketing hardcodeado). */
  const { data: plansData } = usePlans();
  const plansByCode = useMemo(() => {
    const map = {};
    for (const p of plansData?.items ?? []) map[p.code] = p;
    return map;
  }, [plansData]);

  /**
   * Lleva al checkout con el plan real resuelto por code. Pasa planId, nombre,
   * y precios (annual/monthly) para que el checkout ofrezca el billing period.
   * Si el plan no se resuelve (backend caído), pasa lo que haya para no romper.
   */
  const goCheckout = ({ code, name, price }) => {
    const plan = plansByCode[code];
    // El código del plan va en la URL: el checkout lo conserva si se recarga.
    navigate(`/checkout?plan=${encodeURIComponent(code)}`, {
      state: {
        plan: {
          id: plan?.id ?? null,
          code,
          name: plan?.name ?? name,
          priceAnnual: plan?.priceAnnual ?? null,
          priceMonthly: plan?.priceMonthly ?? null,
          requiresVerification: plan?.requiresVerification ?? false,
          price, // display string de la landing (fallback)
        },
      },
    });
  };

  // Comparison rows: label key + price + price colour + the ✓/✗ matrix cells (data).
  const comparison = [
    ["titleClubs", "€500", "gold", "✓✓", "✓", "✓", "✓+C", "✓+C", "✓+C", "✓+C"],
    ["rowBetting", "€500", "gold", "✓✓", "✓", "✓", "✓+C", "✓+C", "✓+C", "✓+C"],
    ["titleMedia", "€250", "blue", "✓✓", "✓", "✓", "✓+C", "✓+C", "✓+C", "✓+C"],
    ["titleAgents", "€150", "green", "✓✓", "✓", "✓", "✓+C", "✓+C", "✓+C", "✓"],
    ["titleScouts", "€150", "green", "✓✓", "✓", "✓", "✓", "✓", "✓", "✓"],
    ["titleAcademies", "€50", "", "✗", "✗", "✗", "✓", "✓", "✓", "✓"],
    ["titleReferees", "€15", "", "✗", "✗", "✗", "✓", "✓", "✗", "✓"],
    ["titleCoaches", "€15", "", "✗", "✗", "✗", "✓", "✓", "✗", "✓"],
    ["rowPkg1", "€25", "green", "✗", "✗", "✗", "✓", "✓", "✗", "✓"],
    ["rowPkg2", "€15", "", "✗", "✗", "✗", "✓", "✓", "✗", "✓"],
    ["titleFans", "€15", "", "✗", "✗", "✗", "✗", "✗", "✗", "✗"],
  ];

  const clubFeatures = [
    { mark: "✓", label: m("fStandings") }, { mark: "✓", label: m("fTeams") },
    { mark: "✓", label: m("fPlayers"), note: m("nSocialContact") }, { mark: "✓", label: m("fIndivPlayers"), note: m("nContact") },
    { mark: "✓", label: m("fIntlCups") }, { mark: "✓", label: m("fIntlComps") },
    { mark: "✓", label: m("fClubIntl") }, { mark: "✓", label: m("fTransfers") },
    { mark: "✓", label: m("fCoaches"), note: m("nContact") }, { mark: "✓", label: m("fReferees"), note: m("nContact") },
    { mark: "✓", label: m("fAcademies"), note: m("nContact") }, { mark: "✓", label: m("fAgents"), note: m("nContact") },
  ];

  const proFeatures = (refereesContact = false) => [
    { mark: "✓", label: m("fStandings") }, { mark: "✓", label: m("fTeams") },
    { mark: "✓", label: m("fPlayersContact") }, { mark: "✓", label: m("fIndivPlayersContact") },
    { mark: "✓", label: m("fIntlCups") }, { mark: "✓", label: m("fTransfers") },
    { mark: "✓", label: refereesContact ? m("fCoachesContact") : m("fCoaches") }, { mark: "✓", label: m("fReferees") },
    { mark: "✓", label: refereesContact ? m("fAcademiesContact") : m("fAcademies") }, { mark: "✓", label: m("fAgents") },
  ];

  const limitedFeatures = [
    { mark: "✓", label: m("fStandings") }, { mark: "✓", label: m("fTeams") },
    { mark: "✗", label: m("fPlayers"), note: m("nNoContact"), noteColor: "var(--text3)" },
    { mark: "✗", label: m("fIndivPlayersShort"), note: m("nNoSocial"), noteColor: "var(--text3)" },
    { mark: "✓", label: m("fCoaches") }, { mark: "✓", label: m("fReferees") },
    { mark: "✗", label: m("fAcademies"), note: "", noteColor: "var(--text3)" }, { mark: "✓", label: m("fAgents") },
  ];

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={m("eyebrow")}
        title={m("title")}
        subtitle={m("sub")}
        badges={<><Badge variant="green">{m("bAnnual")}</Badge><Badge variant="gold">{m("bNoFees")}</Badge><Badge variant="blue">{m("bInstant")}</Badge></>}
      />
      <div className="wrap">
        <TierLabel color="var(--gold)" icon="building">{m("tierEnterprise")}</TierLabel>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="CLUBS" icon="building-2"
            title={m("titleClubs")} titleClass="gold" subtitle={m("subClubs")} price="€500" priceColor="var(--gold)"
            features={clubFeatures} button={{ label: m("btnClubs"), variant: "g" }}
            cardStyle={{ borderColor: "rgba(245,200,66,.4)", background: "linear-gradient(135deg,var(--card),var(--gold-dim))" }} headBorder="rgba(245,200,66,.2)"
          />
          <PlanCard onSubscribe={goCheckout} planCode="BETTING" icon="bar-chart-3"
            title={m("titleBetting")} titleClass="gold" subtitle={m("subBetting")} price="€500" priceColor="var(--gold)"
            features={[
              { mark: "✓", label: m("fAllClub") }, { mark: "★", label: m("fCorners") },
              { mark: "★", label: m("fExtraBetting") }, { mark: "★", label: m("fAdvancedData") },
              { mark: "✓", label: m("fPlayersContact") }, { mark: "✓", label: m("fCoachesContact") },
              { mark: "✓", label: m("fRefereesContact") }, { mark: "✓", label: m("fAcademiesContact") },
            ]}
            note={<div style={{ marginTop: 10, padding: "8px 12px", background: "rgba(245,200,66,.07)", borderRadius: 6, border: "1px solid rgba(245,200,66,.2)", fontSize: 13, color: "var(--gold)" }}><span style={{ display: "inline-flex", verticalAlign: "middle", marginRight: 6 }}><Icon name="star" size={12} /></span>{m("bettingNote")}</div>}
            button={{ label: m("btnBetting"), variant: "o", style: { borderColor: "var(--gold)", color: "var(--gold)" } }}
            cardStyle={{ borderColor: "rgba(245,200,66,.4)", background: "linear-gradient(135deg,var(--card),var(--gold-dim))" }} headBorder="rgba(245,200,66,.2)"
          />
        </div>

        <TierLabel color="var(--blue)" icon="tv">{m("tierMedia")}</TierLabel>
        <div style={{ marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="MEDIA" icon="tv"
            title={m("titleMedia")} titleClass="blue" subtitle={m("subMedia")} price="€250" priceColor="var(--blue)"
            features={clubFeatures} cols={4} button={{ label: m("btnMedia"), variant: "g", style: { maxWidth: 220 } }}
            cardStyle={{ borderColor: "rgba(72,149,239,.35)" }} headBorder="rgba(72,149,239,.2)"
          />
        </div>

        <TierLabel color="var(--green)" icon="search">{m("tierPro")}</TierLabel>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="AGENTS" icon="handshake" title={m("titleAgents")} titleClass="green" subtitle={m("subAgents")} price="€150"
            features={proFeatures(true)} button={{ label: m("btnAgents"), variant: "g" }} cardStyle={{ borderColor: "var(--green-border)" }} />
          <PlanCard onSubscribe={goCheckout} planCode="SCOUTS" icon="search" title={m("titleScouts")} titleClass="green" subtitle={m("subScouts")} price="€150"
            features={proFeatures(false)} button={{ label: m("btnScouts"), variant: "g" }} cardStyle={{ borderColor: "var(--green-border)" }} />
        </div>

        <TierLabel color="var(--text2)" icon="graduation-cap">{m("tierInstitutional")}</TierLabel>
        <div style={{ marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="ACADEMIES" icon="graduation-cap" title={m("titleAcademies")} subtitle={m("subAcademies")} price="€50" priceColor="var(--text)"
            features={limitedFeatures} cols={4}
            note={<RequirementsBox title={m("reqAcademyTitle")} items={[m("reqAcademy1"), m("reqAcademy2"), m("reqAcademy3")]} />}
            button={{ label: m("btnAcademy"), variant: "o", style: { maxWidth: 220 } }} />
        </div>

        <TierLabel color="var(--text3)" icon="briefcase">{m("tierIndividualPro")}</TierLabel>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="REFEREES" icon="square" title={m("titleReferees")} subtitle={m("subReferees")} price="€15" priceColor="var(--text)"
            features={limitedFeatures}
            note={<RequirementsBox title={m("reqTitle")} items={[m("reqRef1"), m("reqRef2"), m("reqTC")]} />}
            button={{ label: m("btnReferee"), variant: "o" }} />
          <PlanCard onSubscribe={goCheckout} planCode="COACHES" icon="briefcase" title={m("titleCoaches")} subtitle={m("subCoaches")} price="€15" priceColor="var(--text)"
            features={limitedFeatures}
            note={<RequirementsBox title={m("reqTitle")} items={[m("reqRef1"), m("reqTC"), m("reqCoachDiploma")]} />}
            button={{ label: m("btnCoach"), variant: "o" }} />
        </div>

        <TierLabel color="var(--red)" icon="circle-dot">{m("tierPlayer")}</TierLabel>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <PlanCard onSubscribe={goCheckout} planCode="PLAYER_PKG1" icon="circle-dot" title={m("titlePlayer")} titleClass="green" subtitle={m("subPlayerVideo")} price="€25"
            features={limitedFeatures}
            note={<RequirementsBox title={m("reqP1Title")} accent="var(--green)" items={[m("reqP1_1"), m("reqIdAge"), m("reqP1TC"), m("reqMinor")]} style={{ background: "rgba(0,212,106,.06)", borderColor: "var(--green-border)" }} />}
            button={{ label: m("btnPlayer1"), variant: "g" }} cardStyle={{ borderColor: "rgba(0,212,106,.25)" }} />
          <PlanCard onSubscribe={goCheckout} planCode="PLAYER_PKG2" icon="circle-dot" title={m("titlePlayer")} subtitle={m("subPlayerImg")} price="€15" priceColor="var(--text)"
            features={limitedFeatures}
            note={<RequirementsBox title={m("reqP2Title")} items={[m("reqP2_1"), m("reqIdAge"), m("reqTC"), m("reqMinor")]} />}
            button={{ label: m("btnPlayer2"), variant: "o" }} />
        </div>

        <TierLabel color="var(--text3)" icon="users">{m("tierFan")}</TierLabel>
        <div style={{ marginBottom: 32 }}>
          <PlanCard onSubscribe={goCheckout} planCode="FANS" icon="users" title={m("titleFans")} subtitle={m("subFans")} price="€15" priceColor="var(--text)"
            features={[{ mark: "✓", label: m("fStandings") }, { mark: "✓", label: m("fTeams") }, { mark: "✗", label: m("fPlayers"), note: m("nNoSocialContact"), noteColor: "var(--text3)" }, { mark: "✗", label: m("fCoachesRefAgents") }]}
            cols={4} button={{ label: m("btnFans"), variant: "o", style: { maxWidth: 200 } }} cardStyle={{ opacity: 0.85 }} />
        </div>

        <TierLabel color="var(--green)" icon="bar-chart-3">{m("tierComparison")}</TierLabel>
        <Card style={{ marginBottom: 8, overflowX: "auto" }}>
          <table className="membership-compare-table" style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th>{m("cPlan")}</th><th className="c">{m("cPrice")}</th><th className="c">{m("cPlayersContact")}</th><th className="c">{m("cIntlComps")}</th>
                <th className="c">{m("cTransfers")}</th><th className="c">{m("cCoaches")}</th><th className="c">{m("cReferees")}</th><th className="c">{m("cAcademies")}</th><th className="c">{m("cAgents")}</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row[0]}>
                  <td style={{ fontWeight: 700 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Icon name={COMPARISON_ICONS[row[0]]} size={15} /><span>{m(row[0])}</span></span></td>
                  <td className="c"><span className={`mn ${row[2]}`}>{row[1]}</span></td>
                  {row.slice(3).map((cell, i) => (
                    <td key={i} className={`c ${cell.includes("✓") ? "green" : "dim"}`}><span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 2 }}><IconText text={cell} size={15} /></span></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: "10px 14px", fontSize: 13, color: "var(--text3)", borderTop: "1px solid var(--border)" }}>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 2, verticalAlign: "middle" }}><IconText text="✓✓" size={14} /></strong> = {m("legendVV")} | <strong style={{ display: "inline-flex", alignItems: "center", gap: 2, verticalAlign: "middle" }}><IconText text="✓+C" size={14} /></strong> = {m("legendVC")} | <strong style={{ display: "inline-flex", alignItems: "center", gap: 2, verticalAlign: "middle" }}><IconText text="✓" size={14} /></strong> = {m("legendV")} | <strong style={{ display: "inline-flex", alignItems: "center", gap: 2, verticalAlign: "middle" }}><IconText text="✗" size={14} /></strong> = {m("legendX")}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default MembershipPage;
