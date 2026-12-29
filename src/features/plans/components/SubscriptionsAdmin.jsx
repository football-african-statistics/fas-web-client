import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import Badge from "../../../components/atoms/Badge";
import {
  usePlans,
  useUserSubscriptions,
  useCreateUserSubscription,
  useRefundSubscription,
} from "../../checkout/hooks/useCheckout";
import { toDateInput } from "../../../lib/dateTime";
import Icon from "../../../components/atoms/Icon";

const GEO = "platform:configure";
const STATUS_VARIANT = { ACTIVE: "green", PENDING_APPROVAL: "gold", EXPIRED: "dim", CANCELLED: "red" };

/**
 * Suscripciones de un usuario (userSubscriptions): se busca por userId (la API
 * no expone un listado de usuarios), se ven sus suscripciones, se da de alta
 * una manual (userSubscriptionCreate) o se reembolsa (subscriptionRefund).
 */
const SubscriptionsAdmin = () => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const [userId, setUserId] = useState("");
  const [notice, setNotice] = useState(null);
  const plans = usePlans({ page: 1, limit: 100 });
  const subs = useUserSubscriptions(userId);
  const create = useCreateUserSubscription();
  const refund = useRefundSubscription();

  const planOptions = (plans.data?.items ?? []).map((p) => ({ value: p.id, label: `${p.name} (€${p.priceAnnual}/yr)` }));

  const onRefund = async (row) => {
    const reason = window.prompt(`Refund reason for "${row.plan?.name ?? row.planId}"?`);
    if (!reason) return;
    setNotice(null);
    try {
      const ok = await refund.mutateAsync({ subscriptionId: row.id, reason, userId });
      setNotice(ok ? "Refund requested." : "The API did not apply the refund.");
    } catch (e) {
      setNotice(e.message);
    }
  };

  return (
    <CrudPanel
      id="subscriptions"
      title={t("sections.subscriptions")}
      icon="credit-card"
      permission={GEO}
      toolbar={
        <form
          style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 12, flexWrap: "wrap" }}
          onSubmit={(e) => { e.preventDefault(); setUserId(draft.trim()); setNotice(null); }}
        >
          <div style={{ minWidth: 320 }}>
            <DashField label="User ID">
              <input className="dash-input" aria-label="User ID" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Cognito user id (sub)" />
            </DashField>
          </div>
          <button type="submit" className="dash-btn dash-btn-o">{t("actions.lookup", "Look up")}</button>
          {notice && <span style={{ fontSize: 12, color: "var(--text2)" }}>{notice}</span>}
        </form>
      }
      createLabel={t("actions.addSubscription", "Add subscription")}
      empty={userId ? "This user has no subscriptions." : "Enter a user ID to see and manage their subscriptions."}
      rows={(subs.data?.items ?? []).map((s) => ({ ...s, name: s.plan?.name ?? s.planId }))}
      loading={Boolean(userId) && subs.isLoading}
      loadError={subs.isError ? subs.error?.message : undefined}
      busy={create.isPending || refund.isPending || !userId}
      editable={false}
      fields={[
        { name: "planId", label: "Plan", type: "select", required: true, options: planOptions, placeholder: "Select a plan" },
        { name: "startDate", label: "Start", type: "date", required: true },
        { name: "endDate", label: "End", type: "date", required: true },
        { name: "autoRenew", label: "Auto-renew", type: "boolean", placeholder: "Select" },
      ]}
      columns={[
        { key: "name", label: "Plan" },
        { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status] ?? "dim"}>{r.status}</Badge> },
        { key: "dates", label: "Period", render: (r) => `${toDateInput(r.startDate)} → ${toDateInput(r.endDate)}` },
        { key: "autoRenew", label: "Renew", align: "center", render: (r) => (r.autoRenew ? <Icon name="check" size={14} /> : "—") },
        { key: "refund", label: "", align: "right", render: (r) => (
          r.status === "ACTIVE"
            ? <DashAction type="button" permission={GEO} variant="r" onClick={() => onRefund(r)}>Refund</DashAction>
            : null
        ) },
      ]}
      toFormValues={() => ({})}
      onCreate={(v) => create.mutateAsync({ ...v, userId })}
      onUpdate={() => Promise.resolve()}
    />
  );
};

export default SubscriptionsAdmin;
