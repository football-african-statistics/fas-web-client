import PropTypes from "prop-types";
import TopNav from "./TopNav";
import SubNav from "./SubNav";
import Footer from "../molecules/Footer";
import LegacyTopNav from "./legacy-nav/LegacyTopNav";
import LegacySubNav from "./legacy-nav/LegacySubNav";
import LegacyFooter from "./legacy-nav/LegacyFooter";
import { NAV_VERSION } from "../../config/navigation";

/** Piezas de cada versión de la navegación (ver config/navigation.js). */
const NAV = {
  v2: { Top: TopNav, Sub: SubNav, Foot: Footer },
  legacy: { Top: LegacyTopNav, Sub: LegacySubNav, Foot: LegacyFooter },
};

/**
 * App shell for the FAS platform: primary nav + section nav, the routed page
 * content, and the global footer. The `fas` class scopes the ported
 * design-system table/link rules. `nav` elige la navegación ("v2" o
 * "legacy"); por defecto, la de config/navigation.js.
 */
const Layout = ({ children, showSubNav = true, nav = NAV_VERSION }) => {
  const { Top, Sub, Foot } = NAV[nav] ?? NAV.v2;
  return (
    <div className="fas">
      <Top />
      {showSubNav && <Sub />}
      <main className="page">{children}</main>
      <Foot />
    </div>
  );
};

Layout.propTypes = {
  children: PropTypes.node.isRequired,
  showSubNav: PropTypes.bool,
  nav: PropTypes.oneOf(["v2", "legacy"]),
};

export default Layout;
