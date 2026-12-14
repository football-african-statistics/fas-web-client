import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import DashField from "../../dashboard/components/DashField";
import { fetchTeam, fetchTeams } from "../../teams/api/teamsApi";

/**
 * Combobox lazy de equipos: un único campo donde se escribe y se elige.
 * Consulta `teams(name: …)}` con debounce, sin cargar los 659 equipos.
 * Mantiene el id en `value` (el filtro de la API) y muestra el nombre.
 */
const TeamFilterSelect = ({ value, onChange }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  // Resuelve el nombre del equipo seleccionado cuando viene del exterior
  // (p. ej. al volver de otra vista), sin depender de un catálogo completo.
  useEffect(() => {
    if (!value) return undefined;
    let active = true;
    fetchTeam(value)
      .then((team) => { if (active) setQuery(team?.name ?? value); })
      .catch(() => { if (active) setQuery(value); });
    return () => { active = false; };
  }, [value]);

  // Carga resultados mientras se escribe; el término vacío trae los primeros.
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await fetchTeams({
          page: 1,
          limit: 50,
          name: query.trim() || undefined,
          signal: controller.signal,
        });
        if (active) setOptions(data?.items ?? []);
      } catch (error) {
        if (active && error?.name !== "AbortError") setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, open]);

  // Cierra al pulsar fuera del control.
  useEffect(() => {
    const onDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (team) => {
    setQuery(team?.name ?? "");
    setOpen(false);
    onChange(team?.id ?? "");
  };

  return (
    <div className="team-filter-combobox" ref={boxRef} style={{ position: "relative", minWidth: 220 }}>
      <DashField label={t("sections.teams", "Teams")}>
        <input
          className="dash-input"
          role="combobox"
          aria-expanded={open}
          aria-controls="team-filter-options"
          aria-label="Team filter"
          value={query}
          placeholder={t("players.allTeams", "All teams")}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        />
      </DashField>
      {open && (
        <div
          id="team-filter-options"
          role="listbox"
          className="dash-select"
          style={{ position: "absolute", zIndex: 20, top: "100%", left: 0, right: 0, maxHeight: 220, overflowY: "auto", padding: 4 }}
        >
          <button
            type="button"
            role="option"
            aria-selected={!value}
            className="dash-btn dash-btn-o"
            style={{ width: "100%", textAlign: "left", marginBottom: 2 }}
            onClick={() => choose(null)}
          >
            {t("players.allTeams", "All teams")}
          </button>
          {loading && options.length === 0 && (
            <div className="dash-empty">{t("actions.loading", "Loading…")}</div>
          )}
          {options.map((team) => (
            <button
              key={team.id}
              type="button"
              role="option"
              aria-selected={value === team.id}
              className="dash-btn dash-btn-o"
              style={{ width: "100%", textAlign: "left", marginBottom: 2 }}
              onClick={() => choose(team)}
            >
              {team.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

TeamFilterSelect.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export default TeamFilterSelect;
