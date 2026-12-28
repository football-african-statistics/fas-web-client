import PropTypes from "prop-types";
import DashField from "../../dashboard/components/DashField";
import { ENTITY_NAME, roleAccessConfig } from "./roleAccessConfig";

/**
 * Campos que cambian según el rol:
 * - EDITOR_COUNTRY -> país
 * - EDITOR_LEAGUE -> competición
 * - CLUB_ADMIN / COACH / REFEREE -> ficha a vincular
 * - resto -> solo identidad/contraseña/rol
 */
const RoleSpecificFields = ({ roleCode, value = {}, onChange, data, disabled = false }) => {
  const cfg = roleAccessConfig(roleCode);
  const set = (key) => (next) => onChange?.({ ...value, [key]: next });

  if (cfg.scope === "COUNTRY") {
    return (
      <DashField label="Country (ISO alpha-2)">
        <select
          className="dash-select"
          value={value.countryCode ?? ""}
          disabled={disabled}
          onChange={(e) => set("countryCode")(e.target.value)}
        >
          <option value="">
            {data.countries.isLoading ? "Loading countries…" : "Select a country"}
          </option>
          {data.countryOptions.map((country) => (
            <option key={country.value} value={country.value}>{country.label}</option>
          ))}
        </select>
      </DashField>
    );
  }

  if (cfg.scope === "LEAGUE") {
    return (
      <DashField label="Competition">
        <select
          className="dash-select"
          value={value.competitionId ?? ""}
          disabled={disabled}
          onChange={(e) => set("competitionId")(e.target.value)}
        >
          <option value="">
            {data.competitions.isLoading ? "Loading competitions…" : "Select a competition"}
          </option>
          {data.competitionOptions.map((competition) => (
            <option key={competition.value} value={competition.value}>{competition.label}</option>
          ))}
        </select>
      </DashField>
    );
  }

  if (cfg.link) {
    const label = {
      team: "Club / national team",
      player: "Player",
      coach: "Coach",
      referee: "Referee",
    }[cfg.link];
    const rows = data.entities[cfg.link] ?? [];
    const name = ENTITY_NAME[cfg.link];
    return (
      <DashField label={label}>
        <select
          className="dash-select"
          value={value.entityId ?? ""}
          disabled={disabled}
          onChange={(e) => set("entityId")(e.target.value)}
        >
          <option value="">
            {data.entitiesLoading ? "Loading…" : "Select a profile"}
          </option>
          {rows.map((row) => (
            <option key={row.id} value={row.id}>{name(row)}{row.userId ? " · linked" : ""}</option>
          ))}
        </select>
      </DashField>
    );
  }

  return null;
};

RoleSpecificFields.propTypes = {
  roleCode: PropTypes.string,
  value: PropTypes.object,
  onChange: PropTypes.func,
  data: PropTypes.shape({
    countries: PropTypes.object,
    competitions: PropTypes.object,
    countryOptions: PropTypes.array,
    competitionOptions: PropTypes.array,
    entities: PropTypes.object,
    entitiesLoading: PropTypes.bool,
  }),
  disabled: PropTypes.bool,
};

export default RoleSpecificFields;
