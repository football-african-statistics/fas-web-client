import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

/** Ruta comodín — cualquier URL desconocida aterriza aquí (antes quedaba en blanco). */
const NotFoundPage = () => {
  const { t } = useTranslation();
  return (
    <div className="wrap" style={{ textAlign: "center", padding: "80px 20px" }}>
      <div style={{ fontSize: 72, fontWeight: 900, fontFamily: "var(--head)", color: "var(--green)" }}>404</div>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginTop: 8 }}>{t("notFound.title", "Page not found")}</h1>
      <p style={{ color: "var(--text2)", maxWidth: 420, margin: "10px auto 24px" }}>
        {t("notFound.sub", "The page you're looking for doesn't exist or has moved.")}
      </p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <Link to="/" className="dash-btn dash-btn-g" style={{ textDecoration: "none" }}>{t("notFound.home", "Back to home")}</Link>
        <Link to="/search" className="dash-btn dash-btn-o" style={{ textDecoration: "none" }}>{t("notFound.search", "Search")}</Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
