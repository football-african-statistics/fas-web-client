import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import Badge from "../../../components/atoms/Badge";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { flagUrl } from "../../map/data/countryCentroids";

const byName = [...AFRICA_COUNTRY_LIST].sort((a, b) => a.name.localeCompare(b.name));

/** Bandera pequeña de un país (PNG local). */
export const Flag = ({ iso, size = 18 }) => (
  <img src={flagUrl(iso)} alt="" style={{ width: size, height: Math.round(size * 2 / 3), objectFit: "cover", borderRadius: 2, flexShrink: 0 }} />
);

Flag.propTypes = { iso: PropTypes.string.isRequired, size: PropTypes.number };

/**
 * Selector de país para los listados (54 países + "Todos"). `counts` (por ISO)
 * añade el número de elementos de cada país a su opción.
 */
export const CountryPicker = ({ value, onChange, counts, allLabel }) => {
  const { t } = useTranslation();
  return (
    <select
      className="dash-select"
      style={{ maxWidth: 260 }}
      aria-label={t("browse.country", "Country")}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">{allLabel ?? t("browse.allCountries", "All countries")}</option>
      {byName.map((c) => (
        <option key={c.iso} value={c.iso}>
          {c.name}{counts ? ` (${counts[c.iso] ?? 0})` : ""}
        </option>
      ))}
    </select>
  );
};

CountryPicker.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  counts: PropTypes.object,
  allLabel: PropTypes.string,
};

/**
 * Cuadrícula de los 54 países con el número de elementos de cada uno. Los que
 * aún no tienen datos se muestran igualmente, marcados como pendientes.
 */
export const CountryGrid = ({ counts, unit, onPick }) => {
  const { t } = useTranslation();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 8 }}>
      {byName.map((c) => {
        const n = counts?.[c.iso] ?? 0;
        return (
          <button
            key={c.iso}
            type="button"
            onClick={() => onPick(c.iso)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--card2)", color: "var(--text)", cursor: "pointer", textAlign: "left", font: "inherit" }}
          >
            <Flag iso={c.iso} />
            <span style={{ flex: 1, fontWeight: 700, fontSize: 12 }}>{c.name}</span>
            {n > 0
              ? <Badge variant="green">{n} {unit}</Badge>
              : <Badge variant="dim">{t("pages.country.pending")}</Badge>}
          </button>
        );
      })}
    </div>
  );
};

CountryGrid.propTypes = {
  counts: PropTypes.object,
  unit: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};

/** Mensaje de "aún no hay datos de este país" para cualquier listado. */
export const PendingCountry = ({ iso, what }) => {
  const { t } = useTranslation();
  const name = AFRICA_COUNTRY_LIST.find((c) => c.iso === iso)?.name ?? iso;
  return (
    <div className="dash-empty" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
      <Flag iso={iso} />
      {t("browse.pendingCountry", { what, country: name, defaultValue: "No {{what}} from {{country}} yet: pending until the data is available." })}
    </div>
  );
};

PendingCountry.propTypes = { iso: PropTypes.string.isRequired, what: PropTypes.string.isRequired };
