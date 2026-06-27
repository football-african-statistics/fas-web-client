import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";

const ageGroups = [
  { g: "U19", count: 18, v: "green" },
  { g: "U17", count: 20, v: "blue" },
  { g: "U15", count: 22, v: "gold" },
  { g: "U13", count: 24, v: "text2" },
];

const staff = [
  ["U19 Coach", "Claude Essama"], ["U17 Coach", "Pierre Nkomo"], ["U15 Coach", "Henri Fogue"],
  ["GK Coach", "Albert Ndi"], ["Fitness", "Jean Abanda"], ["Physio", "Marie Owono"],
];

const u19 = [
  { n: 1, name: "Thierry Mbida", pos: "GK", age: 18 },
  { n: 2, name: "Christophe Ngono", pos: "RB", age: 17 },
  { n: 4, name: "Josué Ateba", pos: "CB", age: 18 },
  { n: 5, name: "Simon Mvondo", pos: "CB", age: 17 },
  { n: 8, name: "Élysée Fouda", pos: "CM", age: 18 },
  { n: 10, name: "Aurélio Beyala ★", pos: "AM", age: 17, star: true },
  { n: 11, name: "Raphaël Enow", pos: "LW", age: 16 },
  { n: 9, name: "Hector Ekome", pos: "ST", age: 18 },
];

const letters = ["A", "B", "C", "D", "E–Z"];

const AcademiesPage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <div className="page-hero" style={{ background: "linear-gradient(135deg,#060e06 0%,#080e08 100%)" }}>
      <div className="page-inner">
        <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 6 }}>{t("pages.academies.eyebrow")}</div>
        <div style={{ fontFamily: "var(--head)", fontSize: 36, fontWeight: 900 }}>{t("pages.academies.title")}</div>
        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t("pages.academies.sub")}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 14 }}>
          {letters.map((l, i) => (
            <div key={l} style={{ background: i === 0 ? "var(--green)" : "var(--card)", color: i === 0 ? "#000" : "var(--text2)", border: i === 0 ? "none" : "1px solid var(--border)", padding: "5px 13px", borderRadius: 6, fontSize: 11, fontWeight: i === 0 ? 800 : 700, cursor: "pointer" }}>{l}</div>
          ))}
        </div>
      </div>
    </div>

    <div className="wrap">
      <div className="grid-2">
        <div>
          <Card>
            <CardHead title="AFY — Académie de Football Yaoundé" right={<Badge variant="green">{t("pages.academies.active")}</Badge>} />
            <CardBody>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                <div className="info-list" style={{ paddingRight: 12 }}>
                  {[[t("pages.academies.kPresident"), "Paul Mbarga"], [t("pages.academies.kOwner"), "AFY Foundation"], [t("pages.academies.kDirector"), "Roger Atangana"], [t("pages.academies.kFounded"), "2001"]].map(([k, v]) => (
                    <div className="info-row" key={k}><span className="ik">{k}</span><span className="iv">{v}</span></div>
                  ))}
                </div>
                <div className="info-list" style={{ paddingLeft: 12, borderLeft: "1px solid var(--border)" }}>
                  {[[t("pages.academies.kGround"), "Complexe Mvan"], [t("pages.academies.kCapacity"), "2,000"], [t("pages.academies.kKit"), t("pages.academies.vKit")], [t("pages.academies.kWebsite"), "afy-cm.org"]].map(([k, v], i) => (
                    <div className="info-row" key={k}><span className="ik">{k}</span><span className={`iv ${i === 3 ? "blue" : ""}`}>{v}</span></div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>{t("pages.academies.ageGroupSquads")}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                  {ageGroups.map((a) => (
                    <div key={a.g} style={{ background: "var(--card2)", borderRadius: 8, padding: 10, textAlign: "center", cursor: "pointer", border: "1px solid var(--border)" }}>
                      <div style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800, color: `var(--${a.v})` }}>{a.g}</div>
                      <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>{a.count} {t("pages.academies.players")}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 8 }}>{t("pages.academies.staff")}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                  {staff.map(([k, v]) => (
                    <div className="info-row" key={k}><span className="ik">{k}</span><span className="iv" style={{ fontSize: 11 }}>{v}</span></div>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHead title={t("pages.academies.u19Squad")} right={<Badge variant="gold">2024/25</Badge>} />
          <div style={{ padding: "0 0 2px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "36px 1fr 70px 44px", gap: 0, padding: "7px 14px", fontSize: 9, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", borderBottom: "1px solid var(--border)" }}>
              <div>#</div><div>{t("pages.academies.thPlayerName")}</div><div>{t("pages.academies.thPosition")}</div><div className="c">{t("pages.academies.thAge")}</div>
            </div>
            {u19.map((p) => (
              <div key={p.n} className="player-row" style={{ display: "grid", gridTemplateColumns: "36px 1fr 70px 44px", padding: "9px 14px", borderBottom: "1px solid rgba(22,37,62,.3)" }}>
                <span className={`pr-num ${p.star ? "green" : ""}`}>{p.n}</span>
                <div className={`pr-name ${p.star ? "green" : ""}`}>{p.name}</div>
                <span className="pr-pos">{p.pos}</span>
                <span style={{ textAlign: "center", fontFamily: "var(--mono)", fontSize: 11, color: "var(--text3)" }}>{p.age}</span>
              </div>
            ))}
            <div style={{ padding: "8px 14px", fontSize: 10, color: "var(--text3)", borderTop: "1px solid var(--border)" }}>{t("pages.academies.footer")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("pages.academies.viewSquad")}</span></div>
          </div>
        </Card>
      </div>
    </div>
  </div>
  );
};

export default AcademiesPage;
