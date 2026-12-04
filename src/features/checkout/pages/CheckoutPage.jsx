import { useState } from "react";
import { useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";
import { useCheckout, usePlans } from "../hooks/useCheckout";
import StatusMessage from "../../../components/molecules/StatusMessage";
import PaymentForm from "../components/PaymentForm";

/** Obtiene la IP pública del cliente (el backend la exige). Fallback a "0.0.0.0". */
async function resolveClientIp() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const { ip } = await res.json();
    return ip || "0.0.0.0";
  } catch {
    return "0.0.0.0";
  }
}

/**
 * Checkout real: el plan va en la URL (`/checkout?plan=SCOUTS&billing=MONTHLY`) y
 * se resuelve con los planes de la API por su código, así que se conserva al
 * recargar, al volver del registro o al compartir el enlace. (Antes llegaba solo
 * por router state y se perdía al recargar.) Se acepta aún el router state
 * { plan } como respaldo. El usuario elige billing period,
 * completa sus datos y método de pago; se llama subscriptionCheckout y se
 * redirige a Payit (redirectUrl). El invoiceNumber se guarda para el polling.
 */
const CheckoutPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const checkout = useCheckout();
  const [params, setParams] = useSearchParams();
  const plans = usePlans();
  const code = params.get("plan") ?? location.state?.plan?.code ?? null;
  const fromApi = code ? (plans.data?.items ?? []).find((p) => p.code === code) : null;
  const plan = fromApi ?? location.state?.plan ?? null;

  // Periodo de pago también en la URL (no los datos de pago: esos nunca se guardan).
  const billingPeriod = params.get("billing") === "MONTHLY" ? "MONTHLY" : "ANNUAL";
  const setBillingPeriod = (b) => {
    const p = new URLSearchParams(params);
    if (code) p.set("plan", code);
    if (b === "MONTHLY") p.set("billing", b); else p.delete("billing");
    setParams(p, { replace: true });
  };
  const [error, setError] = useState(null);

  const price = billingPeriod === "ANNUAL" ? plan?.priceAnnual : plan?.priceMonthly;
  const priceLabel = price != null ? `€${price}` : plan?.price ?? "—";

  const pay = async (billing) => {
    setError(null);
    if (!plan?.id) {
      setError(t("checkout.noPlanId", "This plan is not available for purchase right now."));
      return;
    }
    try {
      const ip = await resolveClientIp();
      const result = await checkout.mutateAsync({
        planId: plan.id,
        billingPeriod,
        ip,
        ...billing,
      });

      if (result?.redirectUrl) {
        /* Guardamos el invoice para el polling al volver, y redirigimos a Payit. */
        sessionStorage.setItem("fas.checkout.invoice", result.invoiceNumber ?? "");
        // El plan también: la pasarela no devuelve el estado y "Reintentar" debe volver a él.
        if (plan?.code) sessionStorage.setItem("fas.checkout.plan", plan.code);
        window.location.href = result.redirectUrl;
        return;
      }
      /* Sin redirectUrl: ir directo a la página de estado con el invoice. */
      navigate("/checkout/success", {
        state: { invoiceNumber: result?.invoiceNumber, plan, billingPeriod },
        replace: true,
      });
    } catch (e) {
      navigate("/checkout/failed", {
        state: { reason: e.message, plan },
        replace: true,
      });
    }
  };

  if (!plan && code && plans.isLoading) return <div className="wrap" style={{ maxWidth: 760 }}><StatusMessage kind="loading" /></div>;
  if (!plan && code && plans.isError) return <div className="wrap" style={{ maxWidth: 760 }}><StatusMessage kind="error" onRetry={() => plans.refetch()} /></div>;

  if (!plan) {
    return (
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h1 style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900, margin: "8px 0 20px" }}>
          {t("checkout.title", "Checkout")}
        </h1>
        <Card><CardBody>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{t("checkout.noPlan", "No plan selected.")}</p>
          <Link to="/membership" className="green" style={{ fontWeight: 700, fontSize: 13 }}>
            {t("checkout.backToPlans", "Back to plans")}
          </Link>
        </CardBody></Card>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <h1 style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900, margin: "8px 0 20px" }}>
        {t("checkout.title", "Checkout")}
      </h1>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 16, alignItems: "start" }}>
        {/* Order summary + billing period */}
        <Card>
          <div className="card-head"><div className="card-title">{t("checkout.summary", "Summary")}</div></div>
          <CardBody>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 10 }}>
              <span style={{ color: "var(--text2)" }}>{t("checkout.plan", "Plan")}</span>
              <span style={{ fontWeight: 700 }}>{plan.name}</span>
            </div>

            {/* Selector de periodo (annual/monthly) según precios del plan */}
            <div className="flex flex-col gap-2 my-3">
              {plan.priceAnnual != null && (
                <label className="flex items-center justify-between gap-2 p-2 rounded cursor-pointer"
                  style={{ border: `1px solid ${billingPeriod === "ANNUAL" ? "var(--green)" : "var(--border)"}` }}>
                  <span className="flex items-center gap-2 text-sm">
                    <input type="radio" checked={billingPeriod === "ANNUAL"} onChange={() => setBillingPeriod("ANNUAL")} />
                    {t("checkout.annual", "Annual")}
                  </span>
                  <span className="mn" style={{ fontWeight: 700 }}>€{plan.priceAnnual}</span>
                </label>
              )}
              {plan.priceMonthly != null && (
                <label className="flex items-center justify-between gap-2 p-2 rounded cursor-pointer"
                  style={{ border: `1px solid ${billingPeriod === "MONTHLY" ? "var(--green)" : "var(--border)"}` }}>
                  <span className="flex items-center gap-2 text-sm">
                    <input type="radio" checked={billingPeriod === "MONTHLY"} onChange={() => setBillingPeriod("MONTHLY")} />
                    {t("checkout.monthly", "Monthly")}
                  </span>
                  <span className="mn" style={{ fontWeight: 700 }}>€{plan.priceMonthly}</span>
                </label>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <span style={{ color: "var(--text2)", fontSize: 13 }}>{t("checkout.amount", "Total")}</span>
              <span className="mn green" style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900 }}>{priceLabel}</span>
            </div>

            {plan.requiresVerification && (
              <div className="mt-3 p-2 rounded text-xs" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)", color: "var(--text2)" }}>
                {t("checkout.requiresVerification", "This plan requires profile verification after purchase.")}
              </div>
            )}

            <Link to="/membership" className="ik" style={{ display: "inline-block", marginTop: 16, color: "var(--text2)" }}>
              {t("checkout.backToPlans", "Back to plans")}
            </Link>
          </CardBody>
        </Card>

        {/* Payment / billing form */}
        <Card>
          <div className="card-head"><div className="card-title">{t("checkout.payWith", "Your details & payment")}</div></div>
          <CardBody>
            {error && (
              <div className="mb-3 p-2 rounded text-xs" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)" }}>
                {error}
              </div>
            )}
            <PaymentForm
              onSubmit={pay}
              loading={checkout.isPending}
              submitLabel={t("checkout.pay", { amount: priceLabel, defaultValue: `Pay ${priceLabel}` })}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default CheckoutPage;
