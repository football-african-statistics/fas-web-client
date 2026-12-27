import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import Badge from "../../../components/atoms/Badge";
import {
  usePlans,
  useCategories,
  useCreatePlan,
  useCreateCategory,
  useUpdatePlan,
  useDeletePlan,
  useUpdateCategory,
  useDeleteCategory,
} from "../../checkout/hooks/useCheckout";

const GEO = "platform:configure";
const boolValue = (v) => (v === undefined || v === null ? "" : String(v));

/**
 * FAS-021 — Planes y categorías de membresía contra la API real
 * (subscriptionPlans / subscriptionCategories + su CRUD completo).
 * El precio mensual lo calcula el backend a partir del anual.
 */
const PlansAdmin = () => {
  const { t } = useTranslation();
  const plans = usePlans({ page: 1, limit: 100 });
  const categories = useCategories({ page: 1, limit: 100 });
  const createPlan = useCreatePlan();
  const createCategory = useCreateCategory();
  const updatePlan = useUpdatePlan();
  const deletePlan = useDeletePlan();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const categoryValues = useCallback((r) => ({
    displayName: r.displayName ?? "",
    code: r.code ?? "",
    uiSortOrder: r.uiSortOrder ?? "",
    isActive: boolValue(r.isActive),
  }), []);
  const planValues = useCallback((r) => ({
    name: r.name ?? "",
    code: r.code ?? "",
    categoryId: r.category?.id ?? "",
    priceAnnual: r.priceAnnual ?? "",
    requiresVerification: boolValue(r.requiresVerification),
    hasContactAccess: boolValue(r.hasContactAccess),
    hasTransferAccess: boolValue(r.hasTransferAccess),
  }), []);

  const categoryOptions = (categories.data?.items ?? []).map((c) => ({ value: c.id, label: c.displayName }));

  return (
    <>
      <CrudPanel
        id="planCategories"
        title={t("sections.planCategories")}
        icon="folder"
        permission={GEO}
        createLabel={t("actions.addCategory", "Add category")}
        empty="No categories yet — add one above."
        rows={(categories.data?.items ?? []).map((c) => ({ ...c, name: c.displayName }))}
        loading={categories.isLoading}
        loadError={categories.isError ? categories.error?.message : undefined}
        busy={createCategory.isPending || updateCategory.isPending || deleteCategory.isPending}
        fields={[
          { name: "displayName", label: "Name", required: true, placeholder: "e.g. Clubs & Academies" },
          { name: "code", label: "Code", required: true, placeholder: "e.g. CLUBS" },
          { name: "uiSortOrder", label: "Order", type: "number", placeholder: "e.g. 1" },
          { name: "isActive", label: "Active", type: "boolean", trueLabel: "Active", falseLabel: "Hidden", placeholder: "Select" },
        ]}
        columns={[
          { key: "displayName", label: "Category" },
          { key: "code", label: "Code" },
          { key: "uiSortOrder", label: "Order", align: "center" },
        ]}
        toFormValues={categoryValues}
        onCreate={(v) => createCategory.mutateAsync(v)}
        onUpdate={(id, v) => updateCategory.mutateAsync({ id, input: v })}
        onDelete={(id) => deleteCategory.mutateAsync(id)}
      />
      <CrudPanel
        id="plans"
        title={t("sections.plans")}
        icon="ticket"
        permission={GEO}
        createLabel={t("actions.addPlan", "Add plan")}
        empty="No plans yet — add one above."
        rows={plans.data?.items ?? []}
        loading={plans.isLoading}
        loadError={plans.isError ? plans.error?.message : undefined}
        busy={createPlan.isPending || updatePlan.isPending || deletePlan.isPending}
        fields={[
          { name: "name", label: "Plan name", required: true, placeholder: "e.g. Clubs" },
          { name: "code", label: "Code", required: true, placeholder: "e.g. CLUB_ANNUAL" },
          { name: "categoryId", label: "Category", type: "select", required: true, options: categoryOptions, placeholder: "Select a category" },
          { name: "priceAnnual", label: "Annual price (€)", type: "number", required: true, placeholder: "500" },
          { name: "requiresVerification", label: "Requires verification", type: "boolean", placeholder: "Select" },
          { name: "hasContactAccess", label: "Contact access", type: "boolean", placeholder: "Select" },
          { name: "hasTransferAccess", label: "Transfer access", type: "boolean", placeholder: "Select" },
        ]}
        columns={[
          { key: "name", label: "Plan" },
          { key: "category", label: "Category", render: (r) => r.category?.displayName ?? "—" },
          { key: "priceAnnual", label: "Annual", align: "center", render: (r) => <span className="mn gold">€{r.priceAnnual}</span> },
          { key: "priceMonthly", label: "Monthly", align: "center", render: (r) => <span className="mn">€{r.priceMonthly}</span> },
          { key: "access", label: "Access", render: (r) => (
            <span style={{ display: "inline-flex", gap: 4 }}>
              {r.hasContactAccess && <Badge variant="blue">Contacts</Badge>}
              {r.hasTransferAccess && <Badge variant="gold">Transfers</Badge>}
              {r.requiresVerification && <Badge variant="dim">Verified</Badge>}
            </span>
          ) },
        ]}
        toFormValues={planValues}
        onCreate={(v) => createPlan.mutateAsync(v)}
        onUpdate={(id, v) => updatePlan.mutateAsync({ id, input: v })}
        onDelete={(id) => deletePlan.mutateAsync(id)}
      />
    </>
  );
};

export default PlansAdmin;
