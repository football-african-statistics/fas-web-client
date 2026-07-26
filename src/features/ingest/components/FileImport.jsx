import { useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { runIngest } from "../services/ingestService";
import { addMatches, addIngestJob } from "../../../app/slices/dataSlice";

/**
 * FAS-014 / FAS-015 / FAS-016 — Importación de partidos por archivo.
 *
 *   kind="excel" → carga masiva desde .xlsx/.xls
 *   kind="ocr"   → extracción de imagen/PDF con OCR (muestra confidence scores)
 *
 * Flujo: seleccionar archivo → escaneo antivirus + extracción (con barra de
 * progreso en vivo) → preview para revisión → confirmar importación. Todo mock;
 * ver ingestService.js. La regla de demo: un archivo con "virus" en el nombre es
 * rechazado por el escaneo.
 */
const KIND_META = {
  excel: { title: "📊 Import from Excel", accept: ".xlsx,.xls", hint: "Accepted: .xlsx, .xls" },
  ocr: { title: "🔍 Extract with OCR", accept: "image/*,.pdf", hint: "Accepted: JPG, PNG, PDF" },
};

const ProgressBar = ({ percent }) => (
  <div style={{ height: 8, background: "var(--card2)", borderRadius: 4, overflow: "hidden", border: "1px solid var(--border)" }}>
    <div style={{ width: `${percent}%`, height: "100%", background: "var(--green)", transition: "width .2s" }} />
  </div>
);
ProgressBar.propTypes = { percent: PropTypes.number.isRequired };

const FileImport = ({ kind }) => {
  const meta = KIND_META[kind];
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | running | review | done | error
  const [prog, setProg] = useState({ phase: "", percent: 0 });
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);

  const pick = (e) => {
    setFile(e.target.files?.[0] || null);
    setStatus("idle"); setError(null); setRows([]); setProg({ phase: "", percent: 0 });
  };

  const start = async () => {
    if (!file) return;
    setStatus("running"); setError(null);
    try {
      const result = await runIngest({ file, kind, onProgress: setProg });
      setRows(result.rows); setStatus("review");
    } catch (e) {
      setError(e.message); setStatus("error");
      dispatch(addIngestJob({ kind, fileName: file.name, rows: 0, status: "failed", editor: user?.email }));
    }
  };

  const confirm = () => {
    dispatch(addMatches(rows.map(({ confidence, ...m }) => m))); // eslint-disable-line no-unused-vars
    dispatch(addIngestJob({ kind, fileName: file.name, rows: rows.length, status: "imported", editor: user?.email }));
    setStatus("done");
  };

  const reset = () => {
    setFile(null); setStatus("idle"); setRows([]); setError(null); setProg({ phase: "", percent: 0 });
  };

  const phaseLabel = prog.phase === "scanning"
    ? "Scanning for malware (ClamAV)…"
    : prog.phase === "extracting"
      ? (kind === "ocr" ? "Running OCR…" : "Parsing spreadsheet…")
      : "";

  return (
    <Card>
      <CardHead title={meta.title} />
      <CardBody>
        {(status === "idle" || status === "running") && (
          <>
            <input type="file" accept={meta.accept} onChange={pick} className="dash-input" disabled={status === "running"} />
            <div style={{ fontSize: 11, color: "var(--text3)", margin: "6px 0 10px" }}>
              {meta.hint} · files are virus-scanned before processing.
            </div>
            <button type="button" className="dash-btn dash-btn-g" onClick={start} disabled={!file || status === "running"}>
              {status === "running" ? "Processing…" : "Upload & process"}
            </button>
            {status === "running" && (
              <div style={{ marginTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text2)", marginBottom: 6 }}>
                  <span>{phaseLabel}</span><span className="mn">{prog.percent}%</span>
                </div>
                <ProgressBar percent={prog.percent} />
              </div>
            )}
          </>
        )}

        {status === "error" && (
          <div role="alert" style={{ padding: "10px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
            ⚠ {error}
            <div style={{ marginTop: 10 }}>
              <button type="button" className="dash-btn dash-btn-o" onClick={reset}>Try another file</button>
            </div>
          </div>
        )}

        {status === "review" && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
              <Badge variant="green">Scan clean</Badge>
              <span style={{ fontSize: 12, color: "var(--text2)" }}>
                {rows.length} rows extracted from “{file.name}”. Review before importing.
              </span>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>League</th><th className="c">Date</th><th>Match</th><th className="c">Score</th>
                    {kind === "ocr" && <th className="c">Conf.</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.league}</td>
                      <td className="c">{r.date}</td>
                      <td>{r.home} vs {r.away}</td>
                      <td className="c"><span className="mn">{r.homeGoals}-{r.awayGoals}</span></td>
                      {kind === "ocr" && (
                        <td className="c"><Badge variant={r.confidence >= 0.85 ? "green" : "gold"}>{Math.round(r.confidence * 100)}%</Badge></td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="button" className="dash-btn dash-btn-g" onClick={confirm}>Confirm import ({rows.length})</button>
              <button type="button" className="dash-btn dash-btn-o" onClick={reset}>Cancel</button>
            </div>
          </>
        )}

        {status === "done" && (
          <div>
            <Badge variant="green">✓ Imported</Badge>
            <span style={{ fontSize: 12, color: "var(--text2)", marginLeft: 8 }}>
              {rows.length} matches added to Match Records.
            </span>
            <div style={{ marginTop: 12 }}>
              <button type="button" className="dash-btn dash-btn-o" onClick={reset}>Import another file</button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

FileImport.propTypes = { kind: PropTypes.oneOf(["excel", "ocr"]).isRequired };

export default FileImport;
