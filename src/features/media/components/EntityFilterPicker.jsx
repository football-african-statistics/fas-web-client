import { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { getStrategy } from "../api/ownerSearchApi";
import Icon from "../../../components/atoms/Icon";

/**
 * Dropdown cuyas opciones se cargan del backend (async). Soporta un modo
 * "searchable" con término de texto y debounce. Depende de `depsKey` para
 * recargar cuando cambian los filtros de los que depende (cascada).
 */
const AsyncSelect = ({ label, placeholder, searchable, loadOptions, value, onChange, depsKey }) => {
  const [options, setOptions] = useState([]);
  const [term, setTerm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const h = setTimeout(async () => {
      setLoading(true);
      try {
        const opts = await loadOptions(term, controller.signal);
        if (active) setOptions(opts ?? []);
      } catch {
        if (active) setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, searchable ? 300 : 0);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(h);
    };
    // depsKey fuerza recarga cuando cambian los filtros padre (cascada)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, depsKey]);

  return (
    <div style={{ display: "grid", gap: 4 }}>
      <span style={{ fontSize: 12, color: "var(--text3)" }}>{label}</span>
      {searchable && (
        <input
          className="dash-input"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={placeholder || "Type to filter…"}
          autoComplete="off"
        />
      )}
      <select
        className="dash-select"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading && options.length === 0}
      >
        <option value="">{loading ? "Loading…" : `— select ${label.toLowerCase()} —`}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
};

AsyncSelect.propTypes = {
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  searchable: PropTypes.bool,
  loadOptions: PropTypes.func.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  depsKey: PropTypes.string,
};

/**
 * Selector de entidad dueña dirigido por la estrategia del ownerType. Renderiza
 * los filtros declarados (cascada), lista los candidatos y permite elegir uno.
 * Comunica la selección al padre vía onChange({ id, label }). Sin UUID manual.
 */
const EntityFilterPicker = ({ ownerType, onChange }) => {
  const strategy = getStrategy(ownerType);
  const [filters, setFilters] = useState({});
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null); // { id, label }
  const boxRef = useRef(null);

  // Al elegir un valor de filtro, limpia los filtros que dependen de él (cascada).
  const setFilter = (key, val) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: val };
      // limpiar dependientes
      (strategy?.filters ?? []).forEach((f) => {
        if (f.dependsOn === key) delete next[f.key];
      });
      return next;
    });
    setSelected(null);
    onChange({ id: "", label: "" });
  };

  // Determina si faltan filtros requeridos para poder listar.
  const missingRequired = (strategy?.filters ?? []).some((f) => f.required && !filters[f.key]);

  // Lista los candidatos cuando cambian filtros / término.
  const depsKey = JSON.stringify(filters) + "|" + term;
  useEffect(() => {
    if (!strategy) return undefined;
    let active = true;
    const controller = new AbortController();
    const h = setTimeout(async () => {
      if (missingRequired) {
        if (active) setResults([]);
        return;
      }
      setLoading(true);
      try {
        const rows = await strategy.list(filters, term, controller.signal);
        if (active) setResults(rows ?? []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, strategy.searchable ? 300 : 0);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(h);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey]);

  if (!strategy) {
    return <div className="dash-empty">This entity type is not available.</div>;
  }

  const pick = (r) => {
    setSelected(r);
    onChange({ id: r.id, label: r.label });
  };

  return (
    <div ref={boxRef} style={{ display: "grid", gap: 10 }}>
      {/* Filtros declarados por la estrategia */}
      {strategy.filters.map((f) => {
        if (f.type === "select") {
          return (
            <div key={f.key} style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text3)" }}>{f.label}</span>
              <select className="dash-select" value={filters[f.key] ?? ""} onChange={(e) => setFilter(f.key, e.target.value)}>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          );
        }
        if (f.type === "text") {
          return (
            <div key={f.key} style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, color: "var(--text3)" }}>{f.label}</span>
              <input className="dash-input" value={filters[f.key] ?? ""} onChange={(e) => setFilter(f.key, e.target.value)} placeholder={f.label} />
            </div>
          );
        }
        if (f.type === "async-select") {
          // Oculta el filtro hasta que su dependencia esté satisfecha (cascada).
          if (f.dependsOn && !filters[f.dependsOn]) return null;
          return (
            <AsyncSelect
              key={f.key}
              label={f.label}
              searchable={f.searchable}
              value={filters[f.key]}
              onChange={(v) => setFilter(f.key, v)}
              depsKey={f.dependsOn ? String(filters[f.dependsOn] ?? "") : "static"}
              loadOptions={(t, signal) => f.loadOptions(filters, signal, t)}
            />
          );
        }
        return null;
      })}

      {/* Búsqueda por nombre (para estrategias searchable) */}
      {strategy.searchable && (
        <div style={{ display: "grid", gap: 4 }}>
          <span style={{ fontSize: 12, color: "var(--text3)" }}>Search by name</span>
          <input className="dash-input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Type a name…" autoComplete="off" />
        </div>
      )}

      {/* Lista de candidatos */}
      <div style={{ border: "1px solid var(--border)", borderRadius: 6, maxHeight: 220, overflowY: "auto" }}>
        {missingRequired ? (
          <div style={{ padding: "8px 12px", color: "var(--text3)", fontSize: 12 }}>Select the required filters above.</div>
        ) : loading ? (
          <div style={{ padding: "8px 12px", color: "var(--text3)", fontSize: 12 }}>Loading…</div>
        ) : results.length === 0 ? (
          <div style={{ padding: "8px 12px", color: "var(--text3)", fontSize: 12 }}>No matches.</div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {results.map((r) => {
              const isSel = selected?.id === r.id;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => pick(r)}
                    style={{
                      display: "block", width: "100%", textAlign: "left", padding: "8px 12px",
                      background: isSel ? "rgba(42,157,79,.12)" : "none", border: "none",
                      borderLeft: isSel ? "3px solid var(--green)" : "3px solid transparent",
                      color: "var(--text)", cursor: "pointer", fontSize: 13,
                    }}
                  >
                    {r.label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected && (
        <div style={{ fontSize: 12, color: "var(--green)" }}><Icon name="check" size={13} /> Selected: {selected.label}</div>
      )}
    </div>
  );
};

EntityFilterPicker.propTypes = {
  ownerType: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default EntityFilterPicker;
