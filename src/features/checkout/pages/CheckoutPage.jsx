import { useNavigate, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";
import { useCheckout } from "../hooks/useCheckout";
import PaymentForm from "../components/PaymentForm";

/**
 * Checkout page reached from a membership plan's "subscribe" button. The plan
 * arrives via router state ({ plan: { name, price } }). Processes a MOCK payment
 * and routes to the success or failed view. Visiting it without a plan shows a
 * fallback with a link back to the plans.
 */
const CheckoutPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const checkout = useCheckout();
  const plan = location.state?.plan;

  const pay = async (card) => {
    try {
      const order = await checkout.mutateAsync({ plan, card });
      navigate("/checkout/success", { state: { order }, replace: true });
    } catch (e) {
      navigate("/checkout/failed", { state: { reason: e.message, plan }, replace: true });
    }
  };

  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <h1 style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900, margin: "8px 0 20px" }}>
        {t("checkout.title")}
      </h1>

      {!plan ? (
        <Card><CardBody>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{t("checkout.noPlan")}</p>
          <Link to="/membership" className="green" style={{ fontWeight: 700, fontSize: 13 }}>{t("checkout.backToPlans")}</Link>
        </CardBody></Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 16, alignItems: "start" }}>
          {/* Order summary */}
          <Card>
            <div className="card-head">
              <div className="card-title">{t("checkout.summary")}</div>
            </div>
            <CardBody>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 10 }}>
                <span style={{ color: "var(--text2)" }}>{t("checkout.plan")}</span>
                <span style={{ fontWeight: 700 }}>{plan.name}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                <span style={{ color: "var(--text2)", fontSize: 13 }}>{t("checkout.amount")}</span>
                <span className="mn green" style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900 }}>{plan.price}</span>
              </div>
              <div style={{ fontSize: 10, color: "var(--text3)", textAlign: "right", marginTop: 2 }}>{t("checkout.oneOff")}</div>
              <Link to="/membership" className="ik" style={{ display: "inline-block", marginTop: 16, color: "var(--text2)" }}>{t("checkout.backToPlans")}</Link>
            </CardBody>
          </Card>

          {/* Payment */}
          <Card>
            <div className="card-head">
              <div className="card-title">{t("checkout.payWith")}</div>
            </div>
            <CardBody>
              <PaymentForm onSubmit={pay} loading={checkout.isPending} amount={plan.price} />
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
