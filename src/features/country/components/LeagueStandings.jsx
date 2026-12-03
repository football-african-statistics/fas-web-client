import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { clubSlug } from "../data/countryLeagues";
import { useCountryStandings, standingsIndexOf } from "../hooks/useCountryStandings";
import { isApiLeague, standingsForLeague } from "../../apiData/data/apiRegistry";
import { useUrlParams } from "../../../lib/useUrlParams";
import StatusMessage from "../../../components/molecules/StatusMessage";
import ClubCrest from "./ClubCrest";

const COLS = ["pld", "w", "d", "l", "gf", "ga", "gd"];
const MARKS = { C: "Champion", R: "Relegated", Q: "Qualified", A: "Advanced to the next phase", O: "Play-off winner", E: "Eliminated", P: "Promoted", T: "Qualified, phase to be decided", X: "Qualified, phase to be decided", Y: "Qualified, phase to be decided" };

/** "22 September 2026" (Wikipedia, en inglés) en el idioma de la interfaz. */
const localDate = (s, lang) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
};

/** Nombre de la tabla (fase/grupo) traducido; null si es genérico ("League table"). */
const stageName = (name, t) => {
  if (!name || /^(league )?(table|standings)$/i.test(name)) return null;
  if (/^regular season$/i.test(name)) return t("standings.stage.regular", "Regular season");
  if (/^championship (play-?offs?|round|stage)$/i.test(name)) return t("standings.stage.championship", "Championship round");
  if (/^relegation (play-?offs?|round|stage)$/i.test(name)) return t("standings.stage.relegation", "Relegation round");
  const g = name.match(/^group ([A-Z0-9]+)$/i);
  return g ? t("pages.country.group", { group: g[1], defaultValue: "Group {{group}}" }) : name;
};


const signed = (n) => (n == null ? "—" : n > 0 ? `+${n}` : String(n));

/** Zonas de la tabla (color + texto de clasificación/descenso) en orden de aparición. */
const zonesOf = (rows) => {
  const seen = new Map();
  rows.forEach((r) => { if (r.color && r.note && !seen.has(`${r.color}|${r.note}`)) seen.set(`${r.color}|${r.note}`, { color: r.color, note: r.note }); });
  return [...seen.values()];
};

const FormPills = ({ form }) => (
  <div className="form-pills" style={{ justifyContent: "center" }}>
    {form.map((f, i) => <span key={i} className={`fp ${f === "W" ? "fw" : f === "D" ? "fd" : "fl"}`}>{f}</span>)}
  </div>
);
FormPills.propTypes = { form: PropTypes.arrayOf(PropTypes.string).isRequired };

const StandingsTable = ({ table, iso, countrySlug }) => {
  const { t, i18n } = useTranslation();
  const withForm = table.rows.some((r) => r.form?.length);
  const zones = zonesOf(table.rows);
  const markLabel = (m) => table.marks?.[m] ?? t(`standings.marks.${m}`, MARKS[m] ?? m);
  const usedMarks = [...new Set(table.rows.flatMap((r) => r.status ?? []))];
  const title = stageName(table.name, t);

  return (
    <div style={{ marginBottom: 18 }}>
      {title && <div className="squad-pos-lbl" style={{ marginBottom: 6 }}>{title}</div>}
      <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 34 }}>#</th>
              <th>{t("standings.club", "Club")}</th>
              {COLS.map((c) => <th key={c} className="c" title={t(`standings.colTitle.${c}`)}>{t(`standings.col.${c}`)}</th>)}
              {withForm && <th className="c">{t("standings.form", "Form")}</th>}
              <th className="r" title={t("standings.colTitle.pts", "Points")}>{t("standings.col.pts", "Pts")}</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r) => {
              const name = r.club ?? r.team;
              const nameEl = (
                <span className="t-name" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <ClubCrest iso={iso} name={name} size={20} />
                  {r.team}
                </span>
              );
              return (
                <tr key={`${r.pos}-${r.team}`} title={r.note ?? undefined}>
                  <td style={{ boxShadow: r.color ? `inset 4px 0 0 ${r.color}` : undefined, paddingLeft: 12 }}>
                    <span className="pos" style={{ color: "var(--text)" }}>{r.pos ?? "—"}</span>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {r.club
                      ? <Link to={`/country/${countrySlug}/club/${clubSlug(r.club)}`} style={{ color: "var(--text)", textDecoration: "none" }}>{nameEl}</Link>
                      : nameEl}
                    {r.status?.map((m) => (
                      <span key={m} title={markLabel(m)} style={{ marginLeft: 6, fontSize: "var(--fs-xs)", fontWeight: 800, color: m === "R" || m === "E" ? "var(--red)" : "var(--green)" }}>({m})</span>
                    ))}
                  </td>
                  {COLS.map((c) => (
                    <td key={c} className="c">
                      <span className={`mn ${c === "w" ? "g" : ""} ${c === "gd" ? (r.gd > 0 ? "g" : r.gd < 0 ? "r" : "") : ""}`}>{c === "gd" ? signed(r.gd) : r[c] ?? "—"}</span>
                    </td>
                  ))}
                  {withForm && <td className="c">{r.form?.length ? <FormPills form={r.form} /> : <span className="dim">—</span>}</td>}
                  <td className="r"><span className="pts">{r.pts ?? "—"}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {(zones.length > 0 || usedMarks.length > 0) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", marginTop: 8 }}>
          {zones.map((z) => (
            <span key={`${z.color}|${z.note}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--fs-sm)", color: "var(--text2)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: z.color, flexShrink: 0 }} />{z.note}
            </span>
          ))}
          {usedMarks.map((m) => <span key={m} style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}><b>({m})</b> {markLabel(m)}</span>)}
        </div>
      )}
      <div style={{ marginTop: 6, fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
        {[
          table.updated && t("standings.updated", { date: localDate(table.updated, i18n.language), defaultValue: "Updated to matches played on {{date}}" }),
          table.rules && t("standings.rules", { rules: table.rules, defaultValue: "Tie-breakers: {{rules}}" }),
        ].filter(Boolean).join(" · ")}
      </div>
    </div>
  );
};

StandingsTable.propTypes = {
  table: PropTypes.shape({
    name: PropTypes.string,
    updated: PropTypes.string,
    rules: PropTypes.string,
    marks: PropTypes.object,
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  iso: PropTypes.string.isRequired,
  countrySlug: PropTypes.string.isRequired,
};

/**
 * Clasificación real de la 1.ª división de un país (data/standings.json,
 * Wikipedia): temporada actual y, si acaba de empezar, la anterior; todas las
 * tablas de la temporada (fase regular, play-offs, grupos). Marcado como
 * "Datos de ejemplo" hasta que la API tenga la competición del país.
 */
const SEASON_PARAM = { season: "" };

const LeagueStandings = ({ iso, leagueId, countrySlug }) => {
  const { t } = useTranslation();
  const index = standingsIndexOf(iso);
  const isStatic = !isApiLeague(leagueId) && index?.league === leagueId;
  const staticQ = useCountryStandings(isStatic ? iso : null);
  // Temporada elegida en la URL (`?season=2023-24`): la tabla histórica se conserva al volver o compartir.
  const [{ season }, update] = useUrlParams(SEASON_PARAM);
  const setSeason = (s) => update({ season: s === data?.seasons[0]?.season ? "" : s });
  // Liga de la API: su clasificación ya está cargada (useApiCountry).
  const data = isStatic ? staticQ.data : standingsForLeague(leagueId, null);
  const isLoading = isStatic && staticQ.isLoading;
  if (!isStatic && !data) return null;
  const current = data?.seasons.find((s) => s.season === season) ?? data?.seasons[0];

  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHead
        title={`📊 ${t("standings.title", "Standings")}`}
      />
      <CardBody>
        {isStatic && staticQ.isError ? <StatusMessage kind="error" onRetry={() => staticQ.refetch()} /> : isLoading || !current ? <StatusMessage kind="loading" /> : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {data.seasons.map((s) => (
                  <button
                    key={s.season}
                    type="button"
                    role="tab"
                    aria-selected={s.season === current.season}
                    className={`dash-btn ${s.season === current.season ? "dash-btn-g" : "dash-btn-o"}`}
                    onClick={() => setSeason(s.season)}
                  >
                    {t("pages.country.seasonLabel", { season: s.season, defaultValue: "Season {{season}}" })}
                  </button>
                ))}
              </div>
            </div>
            {current.tables.map((tb, i) => <StandingsTable key={`${current.season}-${i}`} table={tb} iso={iso} countrySlug={countrySlug} />)}
          </>
        )}
      </CardBody>
    </Card>
  );
};

LeagueStandings.propTypes = {
  iso: PropTypes.string.isRequired,
  leagueId: PropTypes.string.isRequired,
  countrySlug: PropTypes.string.isRequired,
};

export default LeagueStandings;
