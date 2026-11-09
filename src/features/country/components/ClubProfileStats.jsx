import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";

/** Color según la posición en la liga (0-100): verde oscuro, verde claro o amarillo. */
const colorOf = (score) => (score >= 67 ? "#3d7f22" : score >= 34 ? "#79b45a" : "#dfe36d");

const SIZE = 380, C = SIZE / 2, R0 = 22, R = 120;

/** Parte una etiqueta en (como mucho) dos líneas de ~12 caracteres. */
const wrapLabel = (label) => {
  const lines = [""];
  for (const w of label.split(" ")) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + " " + w).length > 12 && lines.length < 2) lines.push(w);
    else lines[lines.length - 1] = cur ? cur + " " + w : w;
  }
  return lines;
};

/** Gráfico polar (rosa): un sector por métrica, largo según su posición en la liga. */
const PolarChart = ({ metrics, labelOf }) => {
  const n = metrics.length;
  const step = (2 * Math.PI) / n;
  const pt = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)];
  const sector = (a0, a1, r) => {
    const [x0, y0] = pt(R0, a0), [x1, y1] = pt(r, a0), [x2, y2] = pt(r, a1), [x3, y3] = pt(R0, a1);
    return `M${x0},${y0} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} L${x3},${y3} A${R0},${R0} 0 0 0 ${x0},${y0} Z`;
  };
  return (
    <svg viewBox={`-70 0 ${SIZE + 140} ${SIZE}`} style={{ width: "100%", display: "block", margin: "0 auto" }} role="img">
      <circle cx={C} cy={C} r={R} fill="var(--card2)" stroke="var(--border)" />
      <circle cx={C} cy={C} r={R0 + (R - R0) / 2} fill="none" stroke="var(--border)" />
      {metrics.map((_, i) => { const [x, y] = pt(R, i * step); return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="var(--border)" />; })}
      {metrics.map((m, i) => (
        <path key={m.key} d={sector(i * step + 0.03, (i + 1) * step - 0.03, R0 + ((R - R0) * Math.max(m.score, 4)) / 100)} fill={colorOf(m.score)}>
          <title>{`${labelOf(m.key)}: ${m.avg} · ${m.rank}°`}</title>
        </path>
      ))}
      <circle cx={C} cy={C} r={R0} fill="var(--card)" />
      <text x={C + 3} y={C - R0 - 2} fontSize="13" fill="var(--text3)">0</text>
      <text x={C + 3} y={C - R0 - (R - R0) / 2 + 10} fontSize="13" fill="var(--text3)">50</text>
      <text x={C + 3} y={C - R + 11} fontSize="13" fill="var(--text3)">100</text>
      {metrics.map((m, i) => {
        const a = (i + 0.5) * step;
        const [x, y] = pt(R + 14, a);
        const lines = wrapLabel(labelOf(m.key));
        const anchor = Math.abs(Math.sin(a)) < 0.2 ? "middle" : Math.sin(a) > 0 ? "start" : "end";
        return (
          <text key={m.key} className="polar-lbl" x={x} y={y + 5 - (lines.length - 1) * 8} fontSize="16" textAnchor={anchor} fill="var(--text2)">
            {lines.map((l, j) => <tspan key={j} x={x} dy={j ? "1.1em" : 0}>{l}</tspan>)}
          </text>
        );
      })}
    </svg>
  );
};
PolarChart.propTypes = { metrics: PropTypes.array.isRequired, labelOf: PropTypes.func.isRequired };

/** Barras horizontales con la misma escala (0-100). */
const BarChart = ({ metrics, labelOf }) => (
  <div style={{ display: "grid", gap: 7 }}>
    {metrics.map((m) => (
      <div key={m.key} style={{ display: "grid", gridTemplateColumns: "150px 1fr 32px", alignItems: "center", gap: 8, fontSize: 12 }}>
        <span style={{ color: "var(--text2)", textAlign: "right" }}>{labelOf(m.key)}</span>
        <span style={{ height: 14, background: "var(--card2)", borderRadius: 3, overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${Math.max(m.score, 2)}%`, background: colorOf(m.score) }} />
        </span>
        <span className="mn" style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{m.score}</span>
      </div>
    ))}
  </div>
);
BarChart.propTypes = { metrics: PropTypes.array.isRequired, labelOf: PropTypes.func.isRequired };

/**
 * Perfil frente a la liga: gráfico (polar o barras) con la posición relativa
 * en cada métrica y tabla con total, puesto, media, media y máximo del grupo.
 * Del equipo (data/clubPerformance.js, por defecto) o de un jugador frente a
 * los de su posición (data/playerSeason.js): `labelPrefix`, `title`,
 * `avgLabel`, `groupLabels` y `note` cambian los textos.
 */
const ClubProfileStats = ({ perf, leagueName, labelPrefix = "pages.countryClub.perf.m", title, avgLabel, groupLabels, note, chartSide = "right", defaultMode = "bar" }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState(defaultMode);
  const labelOf = (k) => t(`${labelPrefix}.${k}`);
  const fmt = (v) => v.toFixed(1);
  const toggle = (
    <div role="radiogroup" aria-label={t("pages.countryClub.perf.chart", "Chart")} style={{ display: "flex", gap: 4 }}>
      {["polar", "bar"].map((k) => (
        <button key={k} type="button" role="radio" aria-checked={mode === k} className={`dash-btn ${mode === k ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setMode(k)}>
          {t(`pages.countryClub.perf.${k}`)}
        </button>
      ))}
    </div>
  );
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHead title={`📊 ${title ?? t("pages.countryClub.perf.title", "Team stats")}`} right={toggle} />
      <CardBody>
        <div className={`perf-grid${chartSide === "right" ? " perf-chart-right" : ""}`}>
          <div>{mode === "polar" ? <PolarChart metrics={perf.metrics} labelOf={labelOf} /> : <BarChart metrics={perf.metrics} labelOf={labelOf} />}</div>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>{t("pages.countryClub.perf.stat", "Statistic")}</th>
                  <th className="c">{t("pages.countryClub.perf.rank", "Rank")}</th>
                  <th className="c">{avgLabel ?? t("pages.countryClub.perf.avg", "Per game")}</th>
                  <th className="c">{groupLabels?.[0] ?? t("pages.countryClub.perf.leagueAvg", "League average")}</th>
                  <th className="c">{groupLabels?.[1] ?? t("pages.countryClub.perf.leagueMax", "League max")}</th>
                </tr>
              </thead>
              <tbody>
                {perf.metrics.map((m) => (
                  <tr key={m.key}>
                    <td style={{ fontWeight: 700 }}>{labelOf(m.key)} <span className="dim" style={{ fontWeight: 400 }}>({m.total})</span></td>
                    <td className="c mn" style={{ color: m.rank <= 3 ? "var(--green)" : undefined }}>{m.rank}°</td>
                    <td className="c mn">{fmt(m.avg)}</td>
                    <td className="c mn">{fmt(m.leagueAvg)}</td>
                    <td className="c mn">{fmt(m.leagueMax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: "var(--fs-sm)", color: "var(--text3)", textAlign: "center" }}>
          {note ?? t("pages.countryClub.perf.note", { league: leagueName, n: perf.played, clubs: perf.clubs, defaultValue: "Values and averages summarise: {{league}} (matches {{n}}/{{n}}, {{clubs}} clubs)" })}
        </div>
      </CardBody>
    </Card>
  );
};

ClubProfileStats.propTypes = {
  perf: PropTypes.shape({ played: PropTypes.number.isRequired, clubs: PropTypes.number.isRequired, metrics: PropTypes.array.isRequired }).isRequired,
  leagueName: PropTypes.string.isRequired,
  labelPrefix: PropTypes.string,
  title: PropTypes.string,
  avgLabel: PropTypes.string,
  groupLabels: PropTypes.arrayOf(PropTypes.string),
  note: PropTypes.string,
  /** Lado del gráfico respecto a la tabla (en móvil, siempre arriba). */
  chartSide: PropTypes.oneOf(["left", "right"]),
  defaultMode: PropTypes.oneOf(["polar", "bar"]),
};

export default ClubProfileStats;
