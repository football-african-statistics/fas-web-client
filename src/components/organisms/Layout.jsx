import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import TopNav from "./TopNav";
import SubNav from "./SubNav";
import Footer from "../molecules/Footer";
import Breadcrumbs from "../molecules/Breadcrumbs";
import ScrollToTop from "../atoms/ScrollToTop";
import { PageCrumbContext } from "./breadcrumbs";
import LegacyTopNav from "./legacy-nav/LegacyTopNav";
import LegacySubNav from "./legacy-nav/LegacySubNav";
import LegacyFooter from "./legacy-nav/LegacyFooter";
import PageErrorBoundary from "./PageErrorBoundary";
import ApiStatusBanner from "./ApiStatusBanner";
import { NAV_VERSION, SHOW_SUBNAV } from "../../config/navigation";

/**
 * Piezas de cada versión de la navegación (ver config/navigation.js). En la v2
 * la barra de sección está oculta (SHOW_SUBNAV) y en su lugar van las migas de pan.
 */
const NAV = {
  v2: { Top: TopNav, Sub: SHOW_SUBNAV ? SubNav : null, Crumbs: Breadcrumbs, Foot: Footer },
  legacy: { Top: LegacyTopNav, Sub: LegacySubNav, Crumbs: null, Foot: LegacyFooter },
};

/**
 * App shell for the FAS platform: primary nav + breadcrumbs (or section nav), the routed page
 * content, and the global footer. The `fas` class scopes the ported
 * design-system table/link rules. `nav` elige la navegación ("v2" o
 * "legacy"); por defecto, la de config/navigation.js.
 */
const Layout = ({ children, showSubNav = true, nav = NAV_VERSION }) => {
  const { Top, Sub, Crumbs, Foot } = NAV[nav] ?? NAV.v2;
  const [crumb, setCrumb] = useState(null);
  const crumbCtx = useMemo(() => ({ crumb, setCrumb }), [crumb]);
  return (
    <PageCrumbContext.Provider value={crumbCtx}>
      <div className="fas">
        <ScrollToTop />
        <Top />
        {showSubNav && Sub && <Sub />}
        {showSubNav && Crumbs && <Crumbs />}
        <main className="page"><ApiStatusBanner /><PageErrorBoundary>{children}</PageErrorBoundary></main>
        <Foot />
      </div>
    </PageCrumbContext.Provider>
  );
};

Layout.propTypes = {
  children: PropTypes.node.isRequired,
  showSubNav: PropTypes.bool,
  nav: PropTypes.oneOf(["v2", "legacy"]),
};

export default Layout;
