import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";

/**
 * Successful (mock) checkout result. Reads the order from router state; a direct
 * visit without an order redirects back to /membership.
 */
const CheckoutSuccessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const order = location.state?.order;

  if (!order) return <Navigate to="/membership" replace />;

  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <Card style={{ marginTop: 24 }}>
        <CardBody style={{ textAlign: "center", padding: 32 }}>
          <div style={{ fontSize: 48, lineHeight: 1 }}>✅</div>
          <h1 style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900, margin: "16px 0 8px" }}>
            {t("checkout.successTitle")}
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.6, marginBottom: 20 }}>
            {t("checkout.successSubtitle")}
          </p>

          <div style={{ textAlign: "left", background: "var(--card2)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.orderLabel")}</span>
              <span className="mn">{order.orderId}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.plan")}</span>
              <span style={{ fontWeight: 700 }}>{order.plan?.name}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.amount")}</span>
              <span className="mn green" style={{ fontWeight: 700 }}>{order.amount}</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22 }}>
            <button type="button" className="btn-explore" style={{ width: "auto", padding: "10px 18px" }} onClick={() => navigate("/dashboard")}>
              {t("checkout.goToDashboard")}
            </button>
            <button type="button" className="plan-btn o" style={{ width: "auto", padding: "10px 18px", margin: 0 }} onClick={() => navigate("/membership")}>
              {t("checkout.viewPlans")}
            </button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default CheckoutSuccessPage;
