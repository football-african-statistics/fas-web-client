import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody } from "../../../components/atoms/Card";
import Icon, { IconText } from "../../../components/atoms/Icon";

const Mark = ({ mark }) => {
  const color = mark === "✗" ? "var(--text3)" : mark === "★" ? "var(--gold)" : "var(--green)";
  return <span style={{ color, fontWeight: 700 }}><IconText text={mark} size={15} /></span>;
};
Mark.propTypes = { mark: PropTypes.string.isRequired };

/** Membership plan card matching the mockup tier cards. */
const PlanCard = ({ title, icon, titleClass = "", subtitle, price, priceColor = "var(--green)", features, cols = 2, button, note, cardStyle, headBorder, onSubscribe, planCode }) => {
  const { t } = useTranslation();
  return (
  <Card style={cardStyle}>
    <div className="card-head" style={headBorder ? { borderColor: headBorder } : undefined}>
      <div>
        <div className={`card-title ${titleClass}`} style={{ fontSize: 17, lineHeight: 1.25 }}>{icon && <span style={{ display: "inline-flex", verticalAlign: "middle", marginRight: 7 }}><Icon name={icon} size={22} /></span>}{title}</div>
        <div style={{ fontSize: 13, color: "var(--text3)", marginTop: 3 }}>{subtitle}</div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontFamily: "var(--head)", fontSize: 34, fontWeight: 900, color: priceColor, lineHeight: 1 }}>{price}</div>
        <div style={{ fontSize: 12, color: "var(--text3)" }}>{t("p5.planOneOff")}</div>
      </div>
    </div>
    <CardBody>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gap: 4 }}>
        {features.map((f, i) => (
          <div key={i} style={{ fontSize: 13, padding: "3px 0", display: "flex", alignItems: "center", gap: 5 }}>
            <Mark mark={f.mark} /> {f.label} {f.note && <span style={{ color: f.noteColor || "var(--gold)", fontSize: 12 }}>{f.note}</span>}
          </div>
        ))}
      </div>
      {note}
      <button
        type="button"
        className={`plan-btn ${button.variant}`}
        style={{ fontSize: 13, ...button.style }}
        onClick={button.onClick || (onSubscribe ? () => onSubscribe({ code: planCode, name: title, price }) : undefined)}
      >
        {button.label}
      </button>
    </CardBody>
  </Card>
  );
};

PlanCard.propTypes = {
  title: PropTypes.node.isRequired,
  icon: PropTypes.string,
  titleClass: PropTypes.string,
  subtitle: PropTypes.string,
  price: PropTypes.string.isRequired,
  priceColor: PropTypes.string,
  features: PropTypes.array.isRequired,
  cols: PropTypes.number,
  button: PropTypes.object.isRequired,
  note: PropTypes.node,
  cardStyle: PropTypes.object,
  headBorder: PropTypes.string,
  onSubscribe: PropTypes.func,
  planCode: PropTypes.string,
};

export default PlanCard;
