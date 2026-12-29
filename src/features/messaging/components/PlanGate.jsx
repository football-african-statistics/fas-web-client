import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import Icon from "../../../components/atoms/Icon";

/**
 * Puerta de acceso por plan. El modelo de FAS abre datos de contacto y stats
 * avanzadas solo a usuarios con membresía. Mock: si hay sesión iniciada se
 * muestra el contenido; si no, se invita a suscribirse / iniciar sesión. Cuando
 * exista el backend, sustituir la condición por la comprobación real del plan.
 */
const PlanGate = ({ children, feature }) => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return children;

  return (
    <div style={{ padding: "14px 16px", borderRadius: 10, border: "1px dashed var(--border)", background: "var(--card2)", textAlign: "center" }}>
      <div style={{ fontSize: 13, fontWeight: 700 }}><Icon name="🔒" size={14} /> {t("planGate.title", { feature: feature ?? t("planGate.contactDetails", "contact details"), defaultValue: "Subscribe to unlock {{feature}}" })}</div>
      <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", margin: "4px 0 10px" }}>{t("planGate.members", "Available to members on an eligible plan.")}</div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
        <Link to="/membership" className="dash-btn dash-btn-g" style={{ textDecoration: "none" }}>{t("planGate.viewPlans", "View plans")}</Link>
        <Link to="/login" className="dash-btn dash-btn-o" style={{ textDecoration: "none" }}>{t("planGate.login", "Log in")}</Link>
      </div>
    </div>
  );
};

PlanGate.propTypes = { children: PropTypes.node, feature: PropTypes.string };

export default PlanGate;
