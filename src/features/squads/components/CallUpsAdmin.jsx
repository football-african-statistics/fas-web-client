import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { selectCallUps, addCallUp, updateCallUp, removeCallUp } from "../../../app/slices/dataSlice";

/**
 * FAS-045 — Gestión de convocatorias de selección nacional. Al guardar se
 * "publica" en el perfil del país (store mock, dataSlice.callUps). Reutiliza
 * CrudPanel con dispatch envuelto en Promise.
 */
const CallUpsAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const callUps = useSelector(selectCallUps);

  const toFormValues = useCallback((r) => ({
    country: r.country,
    competition: r.competition,
    coach: r.coach === "—" ? "" : r.coach,
    players: r.players || "",
  }), []);

  return (
    <CrudPanel
      id="squads"
      title={t("sections.squads")}
      icon="🏳️"
      permission="platform:configure"
      createLabel="Publish call-up"
      empty="No call-ups yet — publish one above."
      rows={callUps}
      fields={[
        { name: "country", label: "Country", required: true, placeholder: "e.g. Senegal" },
        { name: "competition", label: "Competition", type: "select", placeholder: "Select competition", options: [
          { value: "AFCON 2025", label: "AFCON 2025" }, { value: "WC Qualifiers", label: "WC Qualifiers" },
          { value: "CHAN", label: "CHAN" }, { value: "Friendly", label: "Friendly" },
        ] },
        { name: "coach", label: "Head coach", placeholder: "Coach name" },
        { name: "players", label: "Squad", placeholder: "Comma-separated players" },
      ]}
      columns={[
        { key: "country", label: "Country" },
        { key: "competition", label: "Competition", align: "center" },
        { key: "coach", label: "Coach" },
        { key: "players", label: "Squad", render: (r) => <span style={{ fontSize: 11, color: "var(--text2)" }}>{r.players || "—"}</span> },
        { key: "publishedAt", label: "Published", align: "center", render: (r) => <span className="mn">{r.publishedAt}</span> },
      ]}
      toFormValues={toFormValues}
      onCreate={(v) => Promise.resolve(dispatch(addCallUp(v)))}
      onUpdate={(rid, changes) => Promise.resolve(dispatch(updateCallUp({ id: rid, changes })))}
      onDelete={(rid) => Promise.resolve(dispatch(removeCallUp(rid)))}
    />
  );
};

export default CallUpsAdmin;
