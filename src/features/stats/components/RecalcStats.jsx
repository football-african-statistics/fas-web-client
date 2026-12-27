import { useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { selectLeagues } from "../../../app/slices/dataSlice";
import { recalcStats } from "../services/recalcService";

/**
 * FAS-009 — Recálculo de estadísticas bajo demanda. El operador elige una liga y
 * temporada y dispara el proceso (worker async mock). Muestra progreso en vivo y
 * notifica al finalizar. Todo mock; ver recalcService.js.
 */
const RecalcStats = () => {
  const { t } = useTranslation();
  const leagues = useSelector(selectLeagues);
  const [league, setLeague] = useState("");
  const [season, setSeason] = useState("2025/26");
  const [status, setStatus] = useState("idle"); // idle | running | done
  const [prog, setProg] = useState({ percent: 0, step: "" });
  const [result, setResult] = useState(null);

  const run = async () => {
    setStatus("running"); setResult(null); setProg({ percent: 0, step: "" });
    const scope = `${leagues.find((l) => l.id === league)?.name || "All leagues"} · ${season}`;
    const res = await recalcStats({ scope, onProgress: setProg });
    setResult(res); setStatus("done");
  };

  return (
    <DashSection id="recalc" title={t("sections.recalc")} icon="calculator">
      <Card><CardBody>
        <div className="dash-form">
          <DashField label="League">
            <select className="dash-select" value={league} onChange={(e) => setLeague(e.target.value)} disabled={status === "running"}>
              <option value="">All leagues</option>
              {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </DashField>
          <DashField label="Season">
            <input className="dash-input" value={season} onChange={(e) => setSeason(e.target.value)} disabled={status === "running"} placeholder="2025/26" />
          </DashField>
        </div>
        <button type="button" className="dash-btn dash-btn-g" onClick={run} disabled={status === "running"} style={{ marginTop: 4 }}>
          {status === "running" ? "Recalculating…" : "Recalculate statistics"}
        </button>

        {status === "running" && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-sm)", color: "var(--text2)", marginBottom: 6 }}>
              <span>{prog.step}</span><span className="mn">{prog.percent}%</span>
            </div>
            <div style={{ height: 8, background: "var(--card2)", borderRadius: 4, overflow: "hidden", border: "1px solid var(--border)" }}>
              <div style={{ width: `${prog.percent}%`, height: "100%", background: "var(--green)", transition: "width .2s" }} />
            </div>
          </div>
        )}

        {status === "done" && result && (
          <div role="status" style={{ marginTop: 14, padding: "10px 12px", borderRadius: 6, background: "rgba(0,212,106,.1)", border: "1px solid var(--green-border)", color: "var(--text)", fontSize: 12 }}>
            <Badge variant="green">✓ Done</Badge>
            <span style={{ marginLeft: 8 }}>
              Recalculation complete for <strong>{result.scope}</strong> — {result.models} read models updated.
            </span>
          </div>
        )}
      </CardBody></Card>
    </DashSection>
  );
};

export default RecalcStats;
