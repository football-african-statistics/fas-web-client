import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { selectAgents, selectCountries, addAgent, updateAgent, removeAgent } from "../../../app/slices/dataSlice";

/**
 * FAS-034 — CRUD de perfiles de agentes FIFA. Contra el store mock
 * (dataSlice.agents). Alimenta el directorio de agentes por país (FAS-033).
 */
const AgentsAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const agents = useSelector(selectAgents);
  const countries = useSelector(selectCountries);
  const countryName = (cid) => countries.find((c) => c.id === cid)?.name || "—";

  const toFormValues = useCallback((r) => ({
    name: r.name,
    license: r.license === "—" ? "" : r.license,
    company: r.company === "—" ? "" : r.company,
    contact: r.contact || "",
    nationality: r.nationality === "—" ? "" : r.nationality,
    countryId: r.countryId || "",
    players: r.players || "",
  }), []);

  return (
    <CrudPanel
      id="agents"
      title={t("sections.agents")}
      icon="handshake"
      permission={["platform:configure", "editorial:access"]}
      createLabel="Add agent"
      empty="No agents yet — add one above."
      rows={agents}
      fields={[
        { name: "name", label: "Name", required: true, placeholder: "Full name" },
        { name: "license", label: "FIFA licence №", required: true, placeholder: "FIFA-2024-00000" },
        { name: "company", label: "Company", placeholder: "Agency name" },
        { name: "contact", label: "Contact", placeholder: "email or phone" },
        { name: "nationality", label: "Nationality", placeholder: "e.g. Egypt" },
        { name: "countryId", label: "Country", type: "select", placeholder: "Select country", options: countries.map((c) => ({ value: c.id, label: c.name })) },
        { name: "players", label: "Players represented", placeholder: "Comma-separated" },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "license", label: "Licence", render: (r) => <span className="mn">{r.license}</span> },
        { key: "company", label: "Company" },
        { key: "contact", label: "Contact", render: (r) => <span className="mn">{r.contact || "—"}</span> },
        { key: "country", label: "Country", render: (r) => countryName(r.countryId) },
      ]}
      toFormValues={toFormValues}
      onCreate={(v) => Promise.resolve(dispatch(addAgent(v)))}
      onUpdate={(rid, changes) => Promise.resolve(dispatch(updateAgent({ id: rid, changes })))}
      onDelete={(rid) => Promise.resolve(dispatch(removeAgent(rid)))}
    />
  );
};

export default AgentsAdmin;
