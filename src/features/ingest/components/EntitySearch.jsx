import { useState, useEffect, useRef, useCallback } from "react";
import PropTypes from "prop-types";
import Badge from "../../../components/atoms/Badge";

const DEBOUNCE_MS = 350;

/**
 * Autocomplete de resolución de referencias.
 *
 * Busca una entidad por nombre (con debounce), permite seleccionar una existente
 * (reuse) o disparar la creación de una nueva (create). El estado seleccionado se
 * comunica al padre vía `onResolved`.
 *
 * @param {object} props
 * @param {string} props.label — etiqueta del campo.
 * @param {string} props.initialName — texto inicial (viene del OCR).
 * @param {(name:string)=>Promise<{items:Array,total:number}>} props.searchFn — fn de búsqueda.
 * @param {(item:object)=>string} [props.getLabel] — cómo renderizar cada resultado.
 * @param {object|null} props.value — referencia resuelta actual: { action, id, name, label } | null.
 * @param {(resolved:object|null)=>void} props.onResolved — callback con la resolución.
 * @param {boolean} [props.required] — marca la referencia como obligatoria.
 * @param {boolean} [props.allowCreate] — permite el flujo de creación (default true).
 * @param {React.ReactNode} [props.createForm] — form extra para crear (ej. federación en teams).
 */
const EntitySearch = ({
  label,
  initialName = "",
  searchFn,
  getLabel = (it) => it.name || `${it.firstName ?? ""} ${it.lastName ?? ""}`.trim() || it.id,
  value,
  onResolved,
  required = false,
  allowCreate = true,
  createForm = null,
}) => {
  const [query, setQuery] = useState(initialName);
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const timerRef = useRef(null);
  const boxRef = useRef(null);

  const runSearch = useCallback(async (name) => {
    if (!name?.trim()) {
      setResults([]); setTotal(0); setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const { items, total: t } = await searchFn(name);
      setResults(items);
      setTotal(t);
      setSearched(true);
    } catch {
      setResults([]); setTotal(0); setSearched(true);
    } finally {
      setLoading(false);
    }
  }, [searchFn]);

  /* Debounced search when the query changes (only if not already resolved). */
  useEffect(() => {
    if (value) return; // already resolved, no need to search
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => runSearch(query), DEBOUNCE_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [query, value, runSearch]);

  /* Close dropdown on outside click. */
  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const selectExisting = (item) => {
    // Keep the selected record so callers can read metadata that is not part
    // of the label (e.g. a federation's country ISO code).
    onResolved({ action: "reuse", id: item.id, name: getLabel(item), label: getLabel(item), item });
    setOpen(false);
  };

  const startCreate = () => {
    onResolved({ action: "create", name: query.trim(), fields: {} });
    setOpen(false);
  };

  const clearResolution = () => {
    onResolved(null);
    setOpen(true);
  };

  /* Resolved state — show a compact chip. */
  if (value) {
    return (
      <div>
        <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
          {label} {required && <span style={{ color: "var(--red)" }}>*</span>}
        </label>
        <div className="flex items-center gap-2 p-2 rounded" style={{ background: "var(--card2)", border: "1px solid var(--border)" }}>
          <Badge variant={value.action === "reuse" ? "green" : "gold"}>
            {value.action === "reuse" ? "Existing" : "New"}
          </Badge>
          <span className="text-sm flex-1 truncate">{value.label || value.name}</span>
          <button type="button" className="text-xs" style={{ color: "var(--red)" }} onClick={clearResolution}>
            change
          </button>
        </div>
        {/* When creating, render the extra create form (e.g. federation for teams). */}
        {value.action === "create" && createForm}
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
        {label} {required && <span style={{ color: "var(--red)" }}>*</span>}
      </label>
      <input
        type="text"
        className="dash-input w-full"
        value={query}
        placeholder="Search by name…"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
      />

      {open && (query.trim() || loading) && (
        <div
          className="absolute z-20 mt-1 w-full rounded shadow-lg max-h-60 overflow-auto"
          style={{ background: "var(--card1, #1e1e2e)", border: "1px solid var(--border)" }}
        >
          {loading && (
            <div className="px-3 py-2 text-xs" style={{ color: "var(--text3)" }}>Searching…</div>
          )}

          {!loading && results.map((item) => (
            <button
              key={item.id}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-white/10"
              onClick={() => selectExisting(item)}
            >
              {getLabel(item)}
            </button>
          ))}

          {!loading && searched && results.length === 0 && (
            <div className="px-3 py-2 text-xs" style={{ color: "var(--text3)" }}>
              No matches for &quot;{query.trim()}&quot;.
            </div>
          )}

          {!loading && allowCreate && query.trim() && (
            <button
              type="button"
              className="w-full text-left px-3 py-2 text-sm border-t hover:bg-white/10"
              style={{ borderColor: "var(--border)", color: "var(--green)" }}
              onClick={startCreate}
            >
              + Create new &quot;{query.trim()}&quot;
            </button>
          )}
        </div>
      )}

      {searched && total > results.length && (
        <p className="text-xs mt-1" style={{ color: "var(--text3)" }}>
          Showing {results.length} of {total} — refine the search to narrow.
        </p>
      )}
    </div>
  );
};

EntitySearch.propTypes = {
  label: PropTypes.string.isRequired,
  initialName: PropTypes.string,
  searchFn: PropTypes.func.isRequired,
  getLabel: PropTypes.func,
  value: PropTypes.object,
  onResolved: PropTypes.func.isRequired,
  required: PropTypes.bool,
  allowCreate: PropTypes.bool,
  createForm: PropTypes.node,
};

export default EntitySearch;
