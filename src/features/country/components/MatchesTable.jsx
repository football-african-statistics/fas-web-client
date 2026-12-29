import DateFieldInput from "../../../components/molecules/DateFieldInput";
import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import VideoLink from "../../../components/atoms/VideoLink";
import Pagination from "../../../components/molecules/Pagination";
import { IconText } from "../../../components/atoms/Icon";

const PAGE_SIZES = [10, 25, 50];
const RESULT_ORDER = { W: 2, D: 1, L: 0 };

/**
 * Tabla de partidos con filtros, orden, paginación y filas en acordeón (la
 * usan el jugador y el entrenador). Cada `item` es { id, date, home, result,
 * opponent }: `home` = juega en casa, `result` = W/D/L y `opponent` = texto de
 * la búsqueda. Filtros fijos: fechas, rival, resultado y local/visitante;
 * `selects` añade más en la primera fila y `moreSelects` en "Más filtros"
 * ([{ key, label, options: [[valor, texto]], test(item, valor) }]). `columns`:
 * [{ id, label, aria?, className?, sort(item), render(item) }]; la primera
 * lleva el botón que abre el detalle (`renderDetail(item)`) y `videoTo(item)`
 * da la ficha del partido para el icono 🎬.
 */
const MatchesTable = ({ title, items, columns, selects = [], moreSelects = [], renderDetail, videoTo, defaultSort = { key: "date", dir: "desc" } }) => {
  const { t } = useTranslation();
  const extra = [...selects, ...moreSelects];
  const empty = { from: "", to: "", q: "", result: "", venue: "", ...Object.fromEntries(extra.map((s) => [s.key, ""])) };
  const [f, setF] = useState(empty);
  const [more, setMore] = useState(false);
  const [sort, setSort] = useState(defaultSort);
  const [size, setSize] = useState(25);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);

  const q = f.q.trim().toLowerCase();
  const filtered = items.filter((x) => {
    const day = String(x.date).slice(0, 10);
    if (f.from && day < f.from) return false;
    if (f.to && day > f.to) return false;
    if (q && !String(x.opponent).toLowerCase().includes(q)) return false;
    if (f.result && x.result !== f.result) return false;
    if (f.venue && (f.venue === "home") !== x.home) return false;
    return extra.every((s) => !f[s.key] || s.test(x, f[s.key]));
  });
  const col = columns.find((c) => c.id === sort.key) ?? columns[0];
  const dir = sort.dir === "asc" ? 1 : -1;
  const rows = [...filtered].sort((a, b) => {
    const va = col.sort(a), vb = col.sort(b);
    return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * dir;
  });
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * size, cur * size);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const dirty = Object.keys(empty).some((k) => f[k] !== "");
  const field = (label, control, key) => <label key={key} className="fm-field"><span>{label}</span>{control}</label>;
  const select = ({ key, label, options }) => field(label, (
    <select className="dash-select" value={f[key]} onChange={set(key)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  ), key);
  const nCols = columns.length + 2;

  return (
    <div className="matches-table-shell">
      <div className="fm-filters table-controls table-controls-top">
        {field(t("player.fm.fromDate", "From date"), <DateFieldInput className="dash-input fm-date" value={f.from} max={f.to || undefined} onChange={set("from")} />)}
        {field(t("player.fm.toDate", "To date"), <DateFieldInput className="dash-input fm-date" value={f.to} min={f.from || undefined} onChange={set("to")} />)}
        {field(t("player.fm.searchOpponent", "Search opponent"), <input type="search" className="dash-input fm-search" value={f.q} placeholder={t("player.fm.searchPlaceholder", "Search opponent…")} onChange={set("q")} />)}
        {select({ key: "result", label: t("player.fm.allResults", "All results"), options: [["", t("player.fm.allResults", "All results")], ["W", t("player.fm.win", "Win")], ["D", t("player.fm.draw", "Draw")], ["L", t("player.fm.loss", "Loss")]] })}
        {selects.map(select)}
        {select({ key: "venue", label: t("player.fm.homeAway", "Home / Away"), options: [["", t("player.fm.homeAway", "Home / Away")], ["home", t("player.fm.home", "Home")], ["away", t("player.fm.away", "Away")]] })}
        <div className="fm-actions">
          {moreSelects.length > 0 && (
            <button type="button" className={`dash-btn ${more ? "dash-btn-g" : "dash-btn-o"}`} aria-expanded={more} onClick={() => setMore(!more)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ marginRight: 6 }}><path d="M3 4h18l-7 8v6l-4 2v-8z" /></svg>
              {t("player.fm.moreFilters", "More filters")}
            </button>
          )}
          <span className="fm-sep" aria-hidden="true" />
          <button type="button" className="fm-clear" disabled={!dirty} onClick={() => { setF(empty); setPage(1); }}>{t("player.fm.clearFilters", "Clear filters")}</button>
        </div>
        {more && <div className="fm-more">{moreSelects.map(select)}</div>}
      </div>

      <Card className="matches-table-data-card">
        <CardHead title={title} right={<Badge variant="green">{items.length}</Badge>} />
        <div className="fm-scroll">
          <table className="fm-table">
            <thead>
              <tr>
                {columns.map((c) => {
                  const active = sort.key === c.id;
                  return (
                    <th key={c.id} className={c.className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                      <button type="button" className="fm-sort" aria-label={c.aria} onClick={() => setSort({ key: c.id, dir: active && sort.dir === "desc" ? "asc" : "desc" })}>
                        {typeof c.label === "string" ? <IconText text={c.label} size={13} /> : c.label}<span aria-hidden="true" className={`fm-arrow${active ? " on" : ""}`}>{active ? (sort.dir === "asc" ? "▲" : "▼") : "⇅"}</span>
                      </button>
                    </th>
                  );
                })}
                <th className="c" aria-label={t("player.seasonRow.video", "Watch match video")} />
                <th aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => {
                const isOpen = open === x.id;
                const panel = `fm-${x.id}`;
                const toggle = () => setOpen(isOpen ? null : x.id);
                return [
                  <tr key={x.id} className={`fm-row${isOpen ? " open" : ""}`} onClick={toggle}>
                    {columns.map((c, i) => (
                      <td key={c.id} className={c.className}>
                        {i === 0
                          ? <button type="button" className="fm-toggle" aria-expanded={isOpen} aria-controls={panel} onClick={(e) => { e.stopPropagation(); toggle(); }}>{c.render(x)}</button>
                          : c.render(x)}
                      </td>
                    ))}
                    <td className="c" onClick={(e) => e.stopPropagation()}><VideoLink to={videoTo(x)} /></td>
                    <td className="c"><span className="ps-chev" aria-hidden="true">▾</span></td>
                  </tr>,
                  isOpen && <tr key={`${x.id}-detail`} id={panel} className="fm-detail"><td colSpan={nCols}><div className="fm-detail-in">{renderDetail(x)}</div></td></tr>,
                ];
              })}
              {shown.length === 0 && <tr><td colSpan={nCols}><div className="dash-empty">{t("player.fm.noMatch", "No matches with these filters.")}</div></td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="matches-table-controls-card">
        <div className="fm-foot table-controls">
          <span>{t("player.fm.count", { count: rows.length, defaultValue: "{{count}} matches" })}</span>
          <span className="fm-pager">
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {t("player.fm.rowsPerPage", "Rows per page:")}
              <select className="dash-select" style={{ width: "auto" }} value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span className="fm-sep" aria-hidden="true" />
            <Pagination
              page={cur}
              totalPages={pages}
              onPageChange={setPage}
              previousLabel={t("player.fm.previous", "Previous")}
              nextLabel={t("player.fm.next", "Next")}
            />
          </span>
        </div>
      </Card>
    </div>
  );
};

const selectShape = PropTypes.shape({ key: PropTypes.string.isRequired, label: PropTypes.string.isRequired, options: PropTypes.array.isRequired, test: PropTypes.func.isRequired });
MatchesTable.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired, date: PropTypes.string.isRequired })).isRequired,
  columns: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, label: PropTypes.node.isRequired, sort: PropTypes.func.isRequired, render: PropTypes.func.isRequired })).isRequired,
  selects: PropTypes.arrayOf(selectShape),
  moreSelects: PropTypes.arrayOf(selectShape),
  renderDetail: PropTypes.func.isRequired,
  videoTo: PropTypes.func.isRequired,
  defaultSort: PropTypes.shape({ key: PropTypes.string, dir: PropTypes.string }),
};

/** Orden de los resultados para la columna "Resultado": victoria > empate > derrota. */
MatchesTable.resultOrder = (r) => RESULT_ORDER[r] ?? -1;

export default MatchesTable;
