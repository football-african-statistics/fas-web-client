import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import Badge from "../../../components/atoms/Badge";
import { refereeBodies } from "../data/refereeBodies";

/** Insignias FIFA / CAF de un oficial (con su explicación al pasar el ratón). */
const RefereeBodies = ({ iso, name }) => {
  const { t } = useTranslation();
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      {refereeBodies(iso, name).map((b) => (
        <span key={b} title={t(`referees.bodies.${b}Title`)}>
          <Badge variant={b === "FIFA" ? "blue" : "green"}>{b}</Badge>
        </span>
      ))}
    </span>
  );
};

RefereeBodies.propTypes = { iso: PropTypes.string.isRequired, name: PropTypes.string.isRequired };

export default RefereeBodies;
