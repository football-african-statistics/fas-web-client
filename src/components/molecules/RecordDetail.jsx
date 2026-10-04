import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Breadcrumb from "./Breadcrumb";
import PageHero from "./PageHero";
import InfoList from "./InfoList";
import { Card, CardHead, CardBody } from "../atoms/Card";

/**
 * Esqueleto de las páginas de detalle de un registro de la API: miga de pan,
 * hero, estados de carga / no encontrado y una ficha de datos (InfoList).
 * `children` va debajo de la ficha (listas relacionadas, etc.).
 */
const RecordDetail = ({
  loading,
  notFound,
  breadcrumb,
  eyebrow,
  title,
  subtitle,
  badges,
  detailsTitle,
  rows,
  backTo = "/",
  children,
}) => {
  const { t } = useTranslation();

  if (loading) {
    return <div className="wrap"><div className="dash-empty">{t("comp.loading")}</div></div>;
  }
  if (notFound) {
    return (
      <div className="wrap" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>{t("detail.notFound", "Record not found")}</h1>
        <Link to={backTo} className="dash-btn dash-btn-g" style={{ textDecoration: "none", marginTop: 16, display: "inline-block" }}>
          {t("detail.back", "Go back")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      {breadcrumb && <Breadcrumb items={breadcrumb} />}
      <PageHero style={{ background: "var(--bg2)" }} eyebrow={eyebrow} title={title} subtitle={subtitle} badges={badges} />
      <div className="wrap">
        <div className="grid-2">
          <Card>
            <CardHead title={detailsTitle ?? t("detail.details", "Details")} />
            <CardBody><InfoList rows={rows} /></CardBody>
          </Card>
          {children}
        </div>
      </div>
    </div>
  );
};

RecordDetail.propTypes = {
  loading: PropTypes.bool,
  notFound: PropTypes.bool,
  breadcrumb: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.node, to: PropTypes.string })),
  eyebrow: PropTypes.node,
  title: PropTypes.node,
  subtitle: PropTypes.node,
  badges: PropTypes.node,
  detailsTitle: PropTypes.string,
  rows: PropTypes.array,
  backTo: PropTypes.string,
  children: PropTypes.node,
};

export default RecordDetail;
