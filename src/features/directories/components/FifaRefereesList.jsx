import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { refereePath } from "../data/refereeProfile";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { CountryGrid, PendingCountry, Flag } from "../../country/components/CountryBrowse";
import FIFA_REFEREES from "../data/fifaReferees.json";
import RefereeBodies from "./RefereeBodies";
import { isCafReferee } from "../data/refereeBodies";
import { useUrlParams } from "../../../lib/useUrlParams";

const REFEREE_FILTERS = { gender: "", role: "", body: "" };
const ROLES = ["referee", "assistant", "vmo", "futsal", "beach"];
const ROLE_VARIANT = { referee: "gold", assistant: "blue", vmo: "green", futsal: "dim", beach: "dim" };
const counts = Object.fromEntries(Object.entries(FIFA_REFEREES).map(([iso, v]) => [iso, v.officials.length]));

/**
 * Lista FIFA de árbitros internacionales de cada federación africana (FIFA,
 * inside.fifa.com/associations/<código>/referees, extraída el 2026-10-04):
 * árbitros, asistentes, VAR, futsal y fútbol playa, con año de
 * internacionalidad y sexo. Filtros por sexo y función.
 */
const FifaRefereesList = ({ iso, onPickCountry }) => {
  const { t } = useTranslation();
  // Filtros en la URL: se conservan al volver de la ficha de un árbitro.
  const [{ gender, role, body }, update] = useUrlParams(REFEREE_FILTERS);
  const data = iso ? FIFA_REFEREES[iso] : null;
  const country = iso ? AFRICA_COUNTRIES[iso] : null;
  const rows = (data?.officials ?? [])
    .map(([name, roles, since, g]) => ({ name, roles, since, gender: g }))
    .filter((r) => (!gender || r.gender === gender) && (!role || r.roles.includes(role)) && (body !== "CAF" || isCafReferee(iso, r.name)));
  const women = (data?.officials ?? []).filter((o) => o[3] === "F").length;
  const caf = (data?.officials ?? []).filter((o) => isCafReferee(iso, o[0])).length;

  return (
    <Card style={{ overflowX: "auto" }}>
      <CardHead
        title={country
          ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Flag iso={iso} /> {t("referees.fifaListOf", { country: country.name, year: data?.year ?? "", defaultValue: "FIFA international officials {{year}} · {{country}}" })}</span>
          : t("referees.fifaList", "FIFA international officials by country")}
        right={<Badge variant="green">FIFA</Badge>}
      />
      <CardBody>
        {!iso && <CountryGrid counts={counts} unit={t("referees.unit", "officials")} onPick={onPickCountry} />}
        {iso && !data?.officials?.length && <PendingCountry iso={iso} what={t("browse.refereesWhat", "referees")} />}
        {data?.officials?.length > 0 && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
              <select className="dash-select" style={{ maxWidth: 180 }} aria-label="Gender" value={gender} onChange={(e) => update({ gender: e.target.value })}>
                <option value="">{t("referees.allGenders", "Men and women")}</option>
                <option value="M">{t("referees.men", "Men")}</option>
                <option value="F">{t("referees.women", "Women")}</option>
              </select>
              <select className="dash-select" style={{ maxWidth: 220 }} aria-label="Role" value={role} onChange={(e) => update({ role: e.target.value })}>
                <option value="">{t("referees.allRoles", "All roles")}</option>
                {ROLES.map((r) => <option key={r} value={r}>{t(`referees.role.${r}`)}</option>)}
              </select>
              <select className="dash-select" style={{ maxWidth: 200 }} aria-label={t("referees.bodies.label", "FIFA / CAF")} value={body} onChange={(e) => update({ body: e.target.value })}>
                <option value="">{t("referees.bodies.all", "FIFA (all)")}</option>
                <option value="CAF">{t("referees.bodies.cafOnly", "FIFA + CAF appointments")}</option>
              </select>
              <span style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
                {t("referees.summary", { total: data.officials.length, women, defaultValue: "{{total}} officials · {{women}} women" })} · {t("referees.bodies.cafCount", { count: caf, defaultValue: "{{count}} with CAF appointments" })}
              </span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>{t("browse.name", "Name")}</th>
                  <th>{t("referees.roles", "Role")}</th>
                  <th>{t("referees.bodies.label", "FIFA / CAF")}</th>
                  <th className="c">{t("referees.since", "International since")}</th>
                  <th className="r">{t("referees.gender", "Gender")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.name}-${r.roles.join()}`}>
                    <td style={{ fontWeight: 700 }}><Link to={refereePath(iso, r.name)} style={{ color: "var(--text)" }}>{r.name}</Link></td>
                    <td><span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>{r.roles.map((x) => <Badge key={x} variant={ROLE_VARIANT[x] ?? "dim"}>{t(`referees.role.${x}`)}</Badge>)}</span></td>
                    <td><RefereeBodies iso={iso} name={r.name} /></td>
                    <td className="c mn">{r.since ?? "—"}</td>
                    <td className="r">{r.gender === "F" ? t("referees.woman", "Woman") : t("referees.man", "Man")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="dash-empty">{t("referees.noMatch", "No officials match these filters.")}</div>}
          </>
        )}
      </CardBody>
    </Card>
  );
};

FifaRefereesList.propTypes = { iso: PropTypes.string, onPickCountry: PropTypes.func.isRequired };

export default FifaRefereesList;
