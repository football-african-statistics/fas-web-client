import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Breadcrumb from "../../../components/molecules/Breadcrumb";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useLiveStandings } from "../../realtime/hooks/useLiveStandings";

const INITIAL_STANDINGS = [
  { pos: 1, posV: "g", logo: "⚽", bg: "rgba(255,220,0,.1)", name: "Canon Yaoundé", star: true, p: 22, w: 15, d: 4, l: 3, gf: 42, ga: 18, gd: "+24", gdV: "g", form: ["W", "W", "D", "W", "W"], pts: 49, hl: true },
  { pos: 2, posV: "g", logo: "🔵", bg: "rgba(72,149,239,.1)", name: "Coton Sport Garoua", p: 22, w: 13, d: 5, l: 4, gf: 38, ga: 22, gd: "+16", gdV: "g", form: ["W", "L", "W", "W", "D"], pts: 44 },
  { pos: 3, posV: "b", logo: "🟢", bg: "rgba(0,212,106,.1)", name: "Eding Sport FC", p: 22, w: 12, d: 5, l: 5, gf: 35, ga: 25, gd: "+10", gdV: "g", form: ["W", "W", "L", "D", "W"], pts: 41 },
  { pos: 4, posV: "b", logo: "🔴", bg: "rgba(230,57,70,.1)", name: "Fovu Club de Baham", p: 22, w: 11, d: 6, l: 5, gf: 31, ga: 28, gd: "+3", gdV: "g", form: ["D", "W", "W", "L", "D"], pts: 39 },
  { pos: 5, posV: "", logo: "🟣", bg: "rgba(120,80,200,.1)", name: "PWD Bamenda", p: 22, w: 10, d: 7, l: 5, gf: 28, ga: 26, gd: "+2", gdV: "", form: ["D", "W", "D", "W", "L"], pts: 37 },
  { pos: 6, posV: "", logo: "🟡", bg: "rgba(245,200,66,.1)", name: "UMS de Loum", p: 22, w: 9, d: 8, l: 5, gf: 26, ga: 24, gd: "+2", gdV: "", form: ["W", "L", "D", "D", "W"], pts: 35 },
  { pos: 7, posV: "", logo: "🟠", bg: "rgba(200,100,0,.1)", name: "Yong Sport Academy", p: 22, w: 8, d: 9, l: 5, gf: 22, ga: 21, gd: "+1", gdV: "", form: ["D", "W", "D", "L", "D"], pts: 33 },
  { pos: 8, posV: "", logo: "🟢", bg: "rgba(0,180,80,.1)", name: "Tonnerre de Yaoundé", p: 22, w: 8, d: 7, l: 7, gf: 25, ga: 28, gd: "-3", gdV: "r", form: ["L", "W", "D", "L", "W"], pts: 31 },
  { pos: 14, posV: "r", logo: "🔻", bg: "rgba(200,50,50,.1)", name: "Sable FC", releg: true, p: 22, w: 4, d: 5, l: 13, lV: "r", gf: 16, ga: 36, gd: "-20", gdV: "r", form: ["L", "L", "D", "L", "L"], pts: 17, ptsV: "red", dim: true },
];

const scorers = [
  { r: 1, gold: true, flag: "🇨🇲", name: "Stéphane Bahoken", team: "Canon Yaoundé", g: 17, dim: false },
  { r: 2, flag: "🇳🇬", name: "Emmanuel Eto", team: "Coton Sport", g: 13, dim: true },
  { r: 3, flag: "🇨🇲", name: "Joseph Embolo", team: "Eding Sport", g: 11, dim: true },
  { r: 4, flag: "🇨🇲", name: "Guy Fotso", team: "Fovu de Baham", g: 9, dim: true },
];

const minutes = [
  { r: 1, gold: true, flag: "🇨🇲", name: "René Mbida", team: "Canon · GK", v: "1,980", dim: false },
  { r: 2, flag: "🇨🇲", name: "Blaise Malong", team: "Coton · DEF", v: "1,942", dim: true },
  { r: 3, flag: "🇨🇲", name: "Sébastien Kalla", team: "Tonnerre · MID", v: "1,918", dim: true },
];

const LeaguePage = () => {
  const navigate = useNavigate();
  const { t: tr } = useTranslation();
  // FAS-024 — la tabla se actualiza "en tiempo real" (mock) y resalta el cambio.
  const { rows: standings, changed } = useLiveStandings(INITIAL_STANDINGS);
  return (
    <div>
      <Breadcrumb items={[{ label: "🇨🇲 Cameroon", to: "/country" }, { label: "MTN Elite One" }, { label: tr("pages.league.bcStandings") }]} />
      <div className="wrap">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 800 }}>{tr("pages.league.header")}</div>
            <div style={{ fontSize: 11, color: "var(--text3)" }}>{tr("pages.league.sub")}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 800, color: "var(--red)", textTransform: "uppercase", letterSpacing: ".5px" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--red)", display: "inline-block" }} /> Live
            </span>
            <Badge variant="gold">MD 22</Badge>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16 }}>
          <div>
            <Card style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th><th>{tr("pages.league.thClub")}</th>
                    <th className="c">P</th><th className="c">W</th><th className="c">D</th><th className="c">L</th>
                    <th className="c">GF</th><th className="c">GA</th><th className="c">GD</th>
                    <th className="c">{tr("pages.league.thForm")}</th><th className="r">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((t) => (
                    <tr
                      key={t.name}
                      className={t.hl ? "hl" : ""}
                      style={t.name === changed ? { background: "rgba(0,212,106,.14)", transition: "background .4s" } : t.dim ? { opacity: 0.65 } : undefined}
                      onClick={() => navigate("/club")}
                    >
                      <td><span className={`pos ${t.posV}`}>{t.pos}</span></td>
                      <td>
                        <div className="team-cell">
                          <div className="t-logo" style={{ background: t.bg }}>{t.logo}</div>
                          <div>
                            <div className="t-name">{t.name} {t.star && <span className="gold" style={{ fontSize: 9 }}>★</span>}</div>
                            {t.releg && <div style={{ fontSize: 9, color: "var(--red)" }}>{tr("pages.league.relegationZone")}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="c"><span className="mn">{t.p}</span></td>
                      <td className="c"><span className="mn g">{t.w}</span></td>
                      <td className="c"><span className="mn">{t.d}</span></td>
                      <td className="c"><span className={`mn ${t.lV || ""}`}>{t.l}</span></td>
                      <td className="c"><span className="mn">{t.gf}</span></td>
                      <td className="c"><span className="mn">{t.ga}</span></td>
                      <td className="c"><span className={`mn ${t.gdV}`}>{t.gd}</span></td>
                      <td className="c">
                        <div className="form-pills">
                          {t.form.map((f, i) => (
                            <span key={i} className={`fp ${f === "W" ? "fw" : f === "D" ? "fd" : "fl"}`}>{f}</span>
                          ))}
                        </div>
                      </td>
                      <td className="r"><span className={`pts ${t.ptsV || ""}`}>{t.pts}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)", display: "flex", gap: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(0,212,106,.3)", display: "inline-block" }} />CAF CL</div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(72,149,239,.3)", display: "inline-block" }} />CAF Conf</div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(230,57,70,.2)", display: "inline-block" }} />{tr("pages.league.legendRelegation")}</div>
              </div>
            </Card>
          </div>

          <div>
            <Card style={{ marginBottom: 12 }}>
              <CardHead title={tr("pages.league.topScorers")} />
              <div style={{ padding: "4px 14px" }}>
                {scorers.map((s) => (
                  <div className="scorer-row" key={s.r}>
                    <div className={`sc-rank ${s.gold ? "gold" : ""}`}>{s.r}</div>
                    <div className="av">{s.flag}</div>
                    <div className="sc-info">
                      <div className="sc-name" style={{ cursor: "pointer" }} onClick={() => navigate("/player")}>{s.name}</div>
                      <div className="sc-team">{s.team}</div>
                    </div>
                    <div><div className={`sc-goals ${s.dim ? "dim" : ""}`}>{s.g}</div><div className="sc-sub">{tr("pages.league.goals")}</div></div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHead title={tr("pages.league.mostMinutes")} />
              <div style={{ padding: "4px 14px" }}>
                {minutes.map((m) => (
                  <div className="scorer-row" key={m.r}>
                    <div className={`sc-rank ${m.gold ? "gold" : ""}`}>{m.r}</div>
                    <div className="av">{m.flag}</div>
                    <div className="sc-info"><div className="sc-name">{m.name}</div><div className="sc-team">{m.team}</div></div>
                    <div><div className={`sc-goals ${m.dim ? "dim" : ""}`} style={{ fontSize: 18 }}>{m.v}</div><div className="sc-sub">{tr("pages.league.min")}</div></div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaguePage;
