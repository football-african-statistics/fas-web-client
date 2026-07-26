import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import Badge from "../../../components/atoms/Badge";
import { selectPlans, addPlan, updatePlan, removePlan } from "../../../app/slices/dataSlice";

/**
 * FAS-021 — CRUD de planes de membresía. Contra el store mock (dataSlice.plans);
 * la pasarela de pago sigue siendo mock (ver checkout). Reutiliza CrudPanel con
 * el dispatch envuelto en Promise.
 */
const PlansAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const plans = useSelector(selectPlans);

  const toFormValues = useCallback((r) => ({
    name: r.name,
    price: r.price,
    duration: r.duration || "Annual",
    features: r.features || "",
    active: r.active ? "true" : "false",
  }), []);

  return (
    <CrudPanel
      id="plans"
      title={t("sections.plans")}
      icon="🎟"
      permission="platform:configure"
      createLabel="Add plan"
      empty="No plans yet — add one above."
      rows={plans}
      fields={[
        { name: "name", label: "Plan name", required: true, placeholder: "e.g. Clubs" },
        { name: "price", label: "Price (€)", type: "number", required: true, placeholder: "500" },
        { name: "duration", label: "Duration", type: "select", placeholder: "Select duration", options: [
          { value: "Annual", label: "Annual" }, { value: "Monthly", label: "Monthly" }, { value: "Lifetime", label: "Lifetime" },
        ] },
        { name: "features", label: "Features", placeholder: "Comma-separated access included" },
        { name: "active", label: "Active", type: "boolean", trueLabel: "Active", falseLabel: "Hidden", placeholder: "Select" },
      ]}
      columns={[
        { key: "name", label: "Plan" },
        { key: "price", label: "Price", align: "center", render: (r) => <span className="mn gold">€{r.price}</span> },
        { key: "duration", label: "Duration", align: "center" },
        { key: "features", label: "Features", render: (r) => <span style={{ fontSize: 11, color: "var(--text2)" }}>{r.features || "—"}</span> },
        { key: "active", label: "Status", align: "center", render: (r) => <Badge variant={r.active ? "green" : "dim"}>{r.active ? "Active" : "Hidden"}</Badge> },
      ]}
      toFormValues={toFormValues}
      onCreate={(v) => Promise.resolve(dispatch(addPlan(v)))}
      onUpdate={(rid, changes) => Promise.resolve(dispatch(updatePlan({ id: rid, changes })))}
      onDelete={(rid) => Promise.resolve(dispatch(removePlan(rid)))}
    />
  );
};

export default PlansAdmin;
