import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/* ─────────────── Máscaras de entrada (solo dígitos) ─────────────── */

// Número de tarjeta: solo dígitos, máx 19 (13–19 según red), en grupos de 4.
const fmtCard = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
// Caducidad: solo dígitos, máx 4, con "/" automático tras el mes (MM/YY).
const fmtExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
// Genérico: solo dígitos hasta `max` (CVC).
const fmtDigits = (max) => (v) => v.replace(/\D/g, "").slice(0, max);

/**
 * Mock payment form (react-hook-form). Presentational: validates the card
 * fields and calls `onSubmit({ name, number, expiry, cvc })`; the page owns the
 * (mock) processing. Inputs are masked as the user types (card number grouped in
 * 4s, expiry gets an auto "/", numeric-only where applicable). No real card data
 * leaves the browser.
 */
const PaymentForm = ({ onSubmit, loading = false, amount }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ defaultValues: { name: "", number: "", expiry: "", cvc: "" } });

  const submit = (data) => onSubmit(data);

  // Aplica una máscara en cada tecla y sincroniza el valor con react-hook-form.
  const mask = (field, formatter) => (e) =>
    setValue(field, formatter(e.target.value), { shouldValidate: false });

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("checkout.cardName")}</label>
      <input
        className="dash-input"
        placeholder="Sadio Mané"
        autoComplete="cc-name"
        {...register("name", {
          required: t("checkout.required"),
          pattern: { value: /^[\p{L} .'-]{2,}$/u, message: t("checkout.nameInvalid") },
        })}
      />
      {errors.name && <div className="red" style={{ fontSize: 11, marginTop: 4 }}>{errors.name.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("checkout.cardNumber")}</label>
      <input
        className="dash-input"
        inputMode="numeric"
        placeholder="4242 4242 4242 4242"
        autoComplete="cc-number"
        maxLength={23}
        {...register("number", {
          required: t("checkout.required"),
          validate: (v) => /^\d{13,19}$/.test(v.replace(/\s/g, "")) || t("checkout.cardInvalid"),
        })}
        onChange={mask("number", fmtCard)}
      />
      {errors.number && <div className="red" style={{ fontSize: 11, marginTop: 4 }}>{errors.number.message}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
        <div>
          <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("checkout.expiry")}</label>
          <input
            className="dash-input"
            inputMode="numeric"
            placeholder="08/28"
            autoComplete="cc-exp"
            maxLength={5}
            {...register("expiry", {
              required: t("checkout.required"),
              pattern: { value: /^(0[1-9]|1[0-2])\/\d{2}$/, message: t("checkout.expiryInvalid") },
            })}
            onChange={mask("expiry", fmtExpiry)}
          />
          {errors.expiry && <div className="red" style={{ fontSize: 11, marginTop: 4 }}>{errors.expiry.message}</div>}
        </div>
        <div>
          <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("checkout.cvc")}</label>
          <input
            className="dash-input"
            inputMode="numeric"
            placeholder="123"
            autoComplete="cc-csc"
            maxLength={4}
            {...register("cvc", {
              required: t("checkout.required"),
              pattern: { value: /^\d{3,4}$/, message: t("checkout.cvcInvalid") },
            })}
            onChange={mask("cvc", fmtDigits(4))}
          />
          {errors.cvc && <div className="red" style={{ fontSize: 11, marginTop: 4 }}>{errors.cvc.message}</div>}
        </div>
      </div>

      <button type="submit" className="btn-explore" style={{ marginTop: 20 }} disabled={loading}>
        {loading ? t("checkout.processing") : t("checkout.pay", { amount })}
      </button>

      <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 12, lineHeight: 1.5 }}>
        <div>{t("checkout.secureNote")}</div>
        <div style={{ marginTop: 4 }}>{t("checkout.testHint")}</div>
      </div>
    </form>
  );
};

PaymentForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  amount: PropTypes.string,
};

export default PaymentForm;
