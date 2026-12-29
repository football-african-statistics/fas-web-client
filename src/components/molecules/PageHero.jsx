import PropTypes from "prop-types";
import { IconText } from "../atoms/Icon";

/**
 * Standard page hero header (design-system .page-hero / .page-inner).
 * Used by most interior pages (Membership, FAQ, Terms, Competitions, etc.).
 * Callers that need a tinted banner pass `style={{ background: "var(--bg2)" }}`
 * (or another token) so it follows the active theme like the rest of the page.
 */
const PageHero = ({ eyebrow, title, subtitle, badges, style, children }) => (
  <div className="page-hero" style={style}>
    <div className="page-inner">
      {eyebrow && (
        <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 6 }}>
          {typeof eyebrow === "string" ? <IconText text={eyebrow} size={12} /> : eyebrow}
        </div>
      )}
      <div style={{ fontFamily: "var(--head)", fontSize: 36, fontWeight: 900 }}>{typeof title === "string" ? <IconText text={title} size={30} /> : title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{typeof subtitle === "string" ? <IconText text={subtitle} size={13} /> : subtitle}</div>}
      {badges && <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>{badges}</div>}
      {children}
    </div>
  </div>
);

PageHero.propTypes = {
  eyebrow: PropTypes.node,
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  badges: PropTypes.node,
  style: PropTypes.object,
  children: PropTypes.node,
};

export default PageHero;
