import { Component } from "react";
import PropTypes from "prop-types";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import StatusMessage from "../molecules/StatusMessage";

/** ¿Falló la descarga de una parte de la web (p. ej. tras publicar una versión nueva)? */
const isChunkError = (e) => /dynamically imported module|Loading chunk|Importing a module script failed|error loading dynamically/i.test(String(e?.message ?? e));

const Fallback = ({ chunk }) => {
  const { t } = useTranslation();
  return (
    <div className="wrap" style={{ paddingTop: 16 }}>
      <StatusMessage
        kind="error"
        title={chunk ? t("status.newVersionTitle", "There is a new version of FAS") : t("status.pageErrorTitle", "This page couldn't be displayed")}
        detail={chunk
          ? t("status.newVersionDetail", "Part of the page couldn't be downloaded, usually because FAS has just been updated. Reload to get the latest version.")
          : t("status.pageErrorDetail", "Something went wrong while showing it. The rest of FAS still works: you can try again, go back or use the menu.")}
      />
    </div>
  );
};
Fallback.propTypes = { chunk: PropTypes.bool };

class Boundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page error:", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    // Al ir a otra página, se vuelve a intentar.
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    return this.state.error ? <Fallback chunk={isChunkError(this.state.error)} /> : this.props.children;
  }
}
Boundary.propTypes = { children: PropTypes.node, resetKey: PropTypes.string };

/**
 * Barrera de errores de cada página: si una página falla al dibujarse, en lugar de
 * dejar la web en blanco se muestra una explicación clara con "Reintentar", y el
 * menú, las migas y el pie siguen funcionando. Se reinicia al cambiar de página.
 */
const PageErrorBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <Boundary resetKey={pathname}>{children}</Boundary>;
};
PageErrorBoundary.propTypes = { children: PropTypes.node };

export default PageErrorBoundary;
