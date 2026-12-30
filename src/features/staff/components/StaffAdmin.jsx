import { useCallback } from "react";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  selectStaff, selectCountries,
  addStaff, updateStaff, removeStaff,
} from "../../../app/slices/dataSlice";

/**
 * FAS-012 — CRUD de entrenadores y árbitros. Reutiliza el CrudPanel del panel
 * admin (mismo UX que las entidades cableadas a API), pero contra el store mock
 * (dataSlice.staff). El dispatch se envuelve en Promise para encajar con la
 * firma async que espera CrudPanel.
 */
const StaffCrud = ({ type, id, title, icon, orgLabel }) => {
  const dispatch = useDispatch();
  const all = useSelector(selectStaff);
  const countries = useSelector(selectCountries);
  const rows = all.filter((s) => s.type === type);
  const countryName = (cid) => countries.find((c) => c.id === cid)?.name || "—";

  const toFormValues = useCallback((r) => ({
    name: r.name,
    nationality: r.nationality === "—" ? "" : r.nationality,
    org: r.org === "—" ? "" : r.org,
    countryId: r.countryId || "",
    games: r.games || 0,
  }), []);

  return (
    <CrudPanel
      id={id}
      title={title}
      icon={icon}
      permission="platform:configure"
      createLabel={`Add ${type}`}
      empty={`No ${type}s yet — add one above.`}
      rows={rows}
      fields={[
        { name: "name", label: "Name", required: true, placeholder: "Full name" },
        { name: "nationality", label: "Nationality", placeholder: "e.g. Egypt" },
        { name: "org", label: orgLabel, placeholder: orgLabel },
        { name: "countryId", label: "Country", type: "select", placeholder: "Select country", options: countries.map((c) => ({ value: c.id, label: c.name })) },
        { name: "games", label: type === "referee" ? "Matches officiated" : "Matches managed", type: "number", placeholder: "0" },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "nationality", label: "Nationality" },
        { key: "org", label: orgLabel },
        { key: "country", label: "Country", render: (r) => countryName(r.countryId) },
        { key: "games", label: "Games", align: "center" },
      ]}
      toFormValues={toFormValues}
      onCreate={(v) => Promise.resolve(dispatch(addStaff({ ...v, type })))}
      onUpdate={(rid, changes) => Promise.resolve(dispatch(updateStaff({ id: rid, changes })))}
      onDelete={(rid) => Promise.resolve(dispatch(removeStaff(rid)))}
    />
  );
};

StaffCrud.propTypes = {
  type: PropTypes.oneOf(["coach", "referee"]).isRequired,
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  orgLabel: PropTypes.string.isRequired,
};

/** Monta las dos secciones: entrenadores y árbitros. */
const StaffAdmin = () => {
  const { t } = useTranslation();
  return (
    <>
      <StaffCrud type="coach" id="coaches" title={t("sections.coaches")} icon="briefcase" orgLabel="Club / National team" />
      <StaffCrud type="referee" id="referees" title={t("sections.referees")} icon="square" orgLabel="Category / Panel" />
    </>
  );
};

export default StaffAdmin;
