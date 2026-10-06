import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/* ─────────────── Máscaras de entrada (solo dígitos) ─────────────── */

const fmtCard = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const fmtExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const fmtDigits = (max) => (v) => v.replace(/\D/g, "").slice(0, max);

const CRYPTO_CURRENCIES = [
  { value: "USDT_ERC20", label: "USDT (ERC-20)" },
  { value: "TRX_USDT_S2UZ", label: "USDT (TRON)" },
  { value: "USDC_ERC20", label: "USDC (ERC-20)" },
];

const Field = ({ label, error, children }) => (
  <div>
    <label className="ik" style={{ display: "block", marginBottom: 6 }}>{label}</label>
    {children}
    {error && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{error}</div>}
  </div>
);
Field.propTypes = { label: PropTypes.string.isRequired, error: PropTypes.string, children: PropTypes.node };

/**
 * Formulario de checkout completo para el membership real. Recolecta:
 *  - Contacto: firstName, lastName, email, phone
 *  - Facturación: street1, city, state, postalCode, country
 *  - Método de pago: BASIC_CARD (card) | CRYPTO_IN (crypto)
 *
 * `billingPeriod` (MONTHLY/ANNUAL) lo controla la página (según el plan) y se
 * pasa como prop. Al enviar, llama onSubmit con el objeto de campos listo para
 * mapear a CheckoutSubscriptionInput (la página agrega planId, billingPeriod, ip).
 */
const PaymentForm = ({ onSubmit, loading = false, submitLabel }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      firstName: "", lastName: "", email: "", phone: "",
      street1: "", city: "", state: "", postalCode: "", country: "",
      paymentMethod: "BASIC_CARD",
      cardNumber: "", expiry: "", cvv: "",
      cryptoCurrency: "USDT_ERC20",
    },
  });

  const paymentMethod = watch("paymentMethod");
  const isCard = paymentMethod === "BASIC_CARD";

  const mask = (field, formatter) => (e) =>
    setValue(field, formatter(e.target.value), { shouldValidate: false });

  const submit = (data) => {
    /* Separar expiry MM/YY. El backend/Payit exige año de 4 dígitos (YYYY),
       así que expandimos "28" → "2028". */
    const [rawMonth = "", rawYear = ""] = (data.expiry || "").split("/");
    const expMonth = rawMonth;
    const expYear = rawYear.length === 2 ? `20${rawYear}` : rawYear;
    onSubmit({
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      street1: data.street1.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      country: data.country.trim().toUpperCase(),
      paymentMethod: data.paymentMethod,
      ...(isCard
        ? {
            cardNumber: data.cardNumber.replace(/\s/g, ""),
            expMonth,
            expYear,
            cvv: data.cvv,
          }
        : { cryptoCurrency: data.cryptoCurrency }),
    });
  };

  const req = t("checkout.required", "Required");

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
      {/* Contacto */}
      <div>
        <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text1)" }}>
          {t("checkout.contact", "Contact")}
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("checkout.firstName", "First name")} error={errors.firstName?.message}>
            <input className="dash-input w-full" autoComplete="given-name"
              {...register("firstName", { required: req })} />
          </Field>
          <Field label={t("checkout.lastName", "Last name")} error={errors.lastName?.message}>
            <input className="dash-input w-full" autoComplete="family-name"
              {...register("lastName", { required: req })} />
          </Field>
          <Field label={t("checkout.email", "Email")} error={errors.email?.message}>
            <input className="dash-input w-full" type="email" autoComplete="email"
              {...register("email", {
                required: req,
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("checkout.emailInvalid", "Invalid email") },
              })} />
          </Field>
          <Field label={t("checkout.phone", "Phone")} error={errors.phone?.message}>
            <input className="dash-input w-full" autoComplete="tel"
              {...register("phone", { required: req })} />
          </Field>
        </div>
      </div>

      {/* Facturación */}
      <div>
        <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text1)" }}>
          {t("checkout.billingAddress", "Billing address")}
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label={t("checkout.street", "Street")} error={errors.street1?.message}>
              <input className="dash-input w-full" autoComplete="address-line1"
                {...register("street1", {
                  required: req,
                  maxLength: { value: 45, message: t("checkout.streetTooLong", "Max 45 characters") },
                })} />
            </Field>
          </div>
          <Field label={t("checkout.city", "City")} error={errors.city?.message}>
            <input className="dash-input w-full" autoComplete="address-level2"
              {...register("city", { required: req })} />
          </Field>
          <Field label={t("checkout.state", "State / Region")} error={errors.state?.message}>
            <input className="dash-input w-full" autoComplete="address-level1"
              {...register("state", { required: req })} />
          </Field>
          <Field label={t("checkout.postalCode", "Postal code")} error={errors.postalCode?.message}>
            <input className="dash-input w-full" autoComplete="postal-code"
              {...register("postalCode", { required: req })} />
          </Field>
          <Field label={t("checkout.country", "Country (2-letter code)")} error={errors.country?.message}>
            <input className="dash-input w-full" placeholder="e.g. SN" autoComplete="country" maxLength={2}
              {...register("country", {
                required: req,
                pattern: { value: /^[A-Za-z]{2}$/, message: t("checkout.countryInvalid", "Use a 2-letter code") },
              })} />
          </Field>
        </div>
      </div>

      {/* Método de pago */}
      <div>
        <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text1)" }}>
          {t("checkout.paymentMethod", "Payment method")}
        </h4>
        <div className="flex gap-2 mb-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="radio" value="BASIC_CARD" {...register("paymentMethod")} />
            {t("checkout.card", "Card")}
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer ml-4">
            <input type="radio" value="CRYPTO_IN" {...register("paymentMethod")} />
            {t("checkout.crypto", "Crypto")}
          </label>
        </div>

        {isCard ? (
          <div className="flex flex-col gap-3">
            <Field label={t("checkout.cardNumber", "Card number")} error={errors.cardNumber?.message}>
              <input className="dash-input w-full" inputMode="numeric" placeholder="4242 4242 4242 4242"
                autoComplete="cc-number" maxLength={23}
                {...register("cardNumber", {
                  required: req,
                  validate: (v) => /^\d{13,19}$/.test(v.replace(/\s/g, "")) || t("checkout.cardInvalid", "Invalid card"),
                })}
                onChange={mask("cardNumber", fmtCard)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("checkout.expiry", "Expiry (MM/YY)")} error={errors.expiry?.message}>
                <input className="dash-input w-full" inputMode="numeric" placeholder="08/28"
                  autoComplete="cc-exp" maxLength={5}
                  {...register("expiry", {
                    required: req,
                    pattern: { value: /^(0[1-9]|1[0-2])\/\d{2}$/, message: t("checkout.expiryInvalid", "Invalid expiry") },
                  })}
                  onChange={mask("expiry", fmtExpiry)} />
              </Field>
              <Field label={t("checkout.cvv", "CVV")} error={errors.cvv?.message}>
                <input className="dash-input w-full" inputMode="numeric" placeholder="123"
                  autoComplete="cc-csc" maxLength={4}
                  {...register("cvv", {
                    required: req,
                    pattern: { value: /^\d{3,4}$/, message: t("checkout.cvvInvalid", "Invalid CVV") },
                  })}
                  onChange={mask("cvv", fmtDigits(4))} />
              </Field>
            </div>
          </div>
        ) : (
          <Field label={t("checkout.cryptoCurrency", "Cryptocurrency")}>
            <select className="dash-input w-full" {...register("cryptoCurrency")}>
              {CRYPTO_CURRENCIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </Field>
        )}
      </div>

      <button type="submit" className="btn-explore" style={{ marginTop: 8 }} disabled={loading}>
        {loading ? t("checkout.processing", "Processing…") : submitLabel}
      </button>

      <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", lineHeight: 1.5 }}>
        {t("checkout.secureNote", "Your payment is processed securely. You'll be redirected to complete the payment.")}
      </div>
    </form>
  );
};

PaymentForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  submitLabel: PropTypes.string,
};

export default PaymentForm;
