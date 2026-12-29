import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";
import Icon from "../../../components/atoms/Icon";

/**
 * Failed (mock) checkout result. Reads the failure reason + plan from router
 * state; a direct visit without a reason redirects back to /membership.
 * "Try again" returns to the checkout with the same plan preloaded.
 */
const CheckoutFailedPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { reason, plan } = location.state ?? {};

  if (!reason) return <Navigate to="/membership" replace />;

  const message = reason === "payment_declined" ? t("checkout.declined") : t("checkout.failedSubtitle");

  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <Card style={{ marginTop: 24 }}>
        <CardBody style={{ textAlign: "center", padding: 32 }}>
          <div style={{ fontSize: 48, lineHeight: 1 }}><Icon name="❌" size={48} /></div>
          <h1 style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900, margin: "16px 0 8px" }}>
            {t("checkout.failedTitle")}
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.6, marginBottom: 4 }}>
            {t("checkout.failedSubtitle")}
          </p>
          <div role="alert" style={{ margin: "14px 0 20px", padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
            {message}
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button
              type="button"
              className="btn-explore"
              style={{ width: "auto", padding: "10px 18px" }}
              onClick={() => navigate(`/checkout?plan=${encodeURIComponent(plan?.code ?? sessionStorage.getItem("fas.checkout.plan") ?? "")}`, { replace: true })}
              disabled={!plan?.code && !sessionStorage.getItem("fas.checkout.plan")}
            >
              {t("checkout.tryAgain")}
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

export default CheckoutFailedPage;
