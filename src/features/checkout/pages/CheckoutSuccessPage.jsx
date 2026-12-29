import { useMemo } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { usePaymentStatus } from "../hooks/useCheckout";
import { useSelector } from "react-redux";
import { selectUser } from "../../../app/slices/authSlice";
import Icon from "../../../components/atoms/Icon";

/**
 * Página de retorno tras el pago. Payit redirige aquí (perdiendo el router
 * state), así que el invoiceNumber se recupera de la query (?invoice=) o de
 * sessionStorage (guardado antes de redirigir). Hace polling de paymentStatus
 * hasta COMPLETED / FAILED y muestra el estado. Cuando queda COMPLETED, el
 * backend ya creó la cuenta + rol del usuario (por eventos).
 */
const CheckoutSuccessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const invoiceNumber = useMemo(() => {
    const fromState = location.state?.invoiceNumber;
    const fromQuery = new URLSearchParams(location.search).get("invoice");
    const fromStorage = sessionStorage.getItem("fas.checkout.invoice");
    return fromState || fromQuery || fromStorage || null;
  }, [location.state, location.search]);

  const { data: status, error, isLoading } = usePaymentStatus(invoiceNumber);
  const user = useSelector(selectUser);
  const retryPlan = sessionStorage.getItem("fas.checkout.plan");

  if (!invoiceNumber) return <Navigate to="/membership" replace />;

  const paymentStatus = status?.paymentStatus; // PENDING | COMPLETED | FAILED
  const isCompleted = paymentStatus === "COMPLETED";
  const isFailed = paymentStatus === "FAILED";
  const isPending = !paymentStatus || paymentStatus === "PENDING";

  const icon = isCompleted ? "check" : isFailed ? "x" : "timer";
  const title = isCompleted
    ? t("checkout.successTitle", "Payment successful")
    : isFailed
      ? t("checkout.failedTitle", "Payment failed")
      : t("checkout.pendingTitle", "Confirming your payment…");

  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <Card style={{ marginTop: 24 }}>
        <CardBody style={{ textAlign: "center", padding: 32 }}>
          <div style={{ fontSize: 48, lineHeight: 1 }}><Icon name={icon} size={48} /></div>
          <h1 style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900, margin: "16px 0 8px" }}>{title}</h1>

          {isPending && (
            <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>
              {t("checkout.pendingSubtitle", "We're waiting for the payment confirmation. This can take a few moments.")}
            </p>
          )}
          {isCompleted && (
            <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>
              {t("checkout.successSubtitle", "Your subscription is active. Your account and role are ready.")}
            </p>
          )}
          {isFailed && (
            <p style={{ color: "var(--text2)", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>
              {t("checkout.failedSubtitle", "The payment could not be completed.")}
            </p>
          )}

          {/* Detalle del pago */}
          <div style={{ textAlign: "left", background: "var(--card2)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 13, marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.invoice", "Invoice")}</span>
              <span className="mn">{invoiceNumber}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, alignItems: "center" }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.status", "Status")}</span>
              <Badge variant={isCompleted ? "green" : isFailed ? "red" : "gold"}>
                {paymentStatus ?? (isLoading ? "…" : "PENDING")}
              </Badge>
            </div>
            {status?.amount != null && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text2)" }}>{t("checkout.amount", "Amount")}</span>
                <span className="mn green" style={{ fontWeight: 700 }}>{status.amount} {status.currency}</span>
              </div>
            )}
          </div>

          {/* Sin el error técnico: qué pasa y qué hacer. */}
          {error && (
            <div className="mt-3 text-xs" role="alert" style={{ color: "var(--text2)" }}>
              {t("checkout.statusError", "We can't check the payment status right now. If the payment went through, your access will be activated anyway: check again in a few minutes or sign in later.")}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22 }}>
            {isCompleted && (
              // El acceso del plan llega en la sesión: sin sesión, se entra y se vuelve a Mi cuenta.
              <button type="button" className="btn-explore" style={{ width: "auto", padding: "10px 18px" }} onClick={() => navigate(user ? "/dashboard/account" : `/login?next=${encodeURIComponent("/dashboard/account")}`)}>
                {user ? t("checkout.goToAccount", "Go to my account") : t("checkout.signInToUse", "Sign in to use your plan")}
              </button>
            )}
            {isFailed && (
              <button type="button" className="btn-explore" style={{ width: "auto", padding: "10px 18px" }} onClick={() => navigate(retryPlan ? `/checkout?plan=${encodeURIComponent(retryPlan)}` : "/membership")}>
                {t("checkout.tryAgain", "Try again")}
              </button>
            )}
            <button type="button" className="plan-btn o" style={{ width: "auto", padding: "10px 18px", margin: 0 }} onClick={() => navigate("/membership")}>
              {t("checkout.viewPlans", "View plans")}
            </button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default CheckoutSuccessPage;
