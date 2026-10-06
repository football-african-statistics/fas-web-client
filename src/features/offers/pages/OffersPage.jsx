import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import EntityTable from "../../dashboard/components/EntityTable";
import DashAction from "../../dashboard/components/DashAction";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { offersForUser, setOfferStatus, removeOffer } from "../../../app/slices/dataSlice";

const STATUS_VARIANT = { pending: "gold", accepted: "green", rejected: "red" };

/**
 * Ofertas y negociaciones scoped al usuario. Cubre las ofertas que envían
 * clubes/agentes y reciben jugadores/coaches (contrato, préstamo,
 * representación). Mock (dataSlice.offers).
 */
const OffersPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const offers = useSelector((s) => offersForUser(s, user?.email));
  const received = offers.filter((o) => o.to === user?.email);
  const sent = offers.filter((o) => o.from === user?.email);

  return (
    <>
      <DashboardTopbar title={t("offers.title", "Offers")} subtitle={user?.email} />

      <DashSection id="received" title={t("offers.received", "Received")} icon="📥">
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={received}
            empty="No offers received."
            columns={[
              { key: "from", label: "From", render: (r) => <span className="mn">{r.from}</span> },
              { key: "subject", label: "Subject" },
              { key: "type", label: "Type", align: "center", render: (r) => <Badge variant="blue">{r.type}</Badge> },
              { key: "amount", label: "Amount", align: "center" },
              { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge> },
              { key: "actions", label: "Actions", align: "right", render: (r) => (
                r.status === "pending" ? (
                  <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}>
                    <DashAction variant="g" onClick={() => dispatch(setOfferStatus({ id: r.id, status: "accepted" }))}>Accept</DashAction>
                    <DashAction variant="r" onClick={() => dispatch(setOfferStatus({ id: r.id, status: "rejected" }))}>Reject</DashAction>
                  </span>
                ) : <span style={{ color: "var(--text3)", fontSize: "var(--fs-sm)" }}>—</span>
              ) },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="sent" title={t("offers.sent", "Sent")} icon="📤">
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={sent}
            onDelete={(r) => dispatch(removeOffer(r.id))}
            empty="No offers sent."
            columns={[
              { key: "to", label: "To", render: (r) => <span className="mn">{r.to}</span> },
              { key: "subject", label: "Subject" },
              { key: "type", label: "Type", align: "center", render: (r) => <Badge variant="blue">{r.type}</Badge> },
              { key: "amount", label: "Amount", align: "center" },
              { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge> },
            ]}
          />
        </Card>
      </DashSection>
    </>
  );
};

export default OffersPage;
