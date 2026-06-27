import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";

/** Small group standings table used across competition pages. */
const GroupTable = ({ title, teams }) => {
  const { t } = useTranslation();
  return (
  <Card>
    <CardHead title={title} />
    <CardBody>
      <table>
        <thead><tr><th>{t("comp.thTeam")}</th><th className="c">P</th><th className="c">Pts</th></tr></thead>
        <tbody>
          {teams.map((t, i) => (
            <tr key={i} className={t.hl ? "hl" : ""}>
              <td>{t.name}</td>
              <td className="c"><span className="mn">{t.p}</span></td>
              <td className="c"><span className="pts">{t.pts}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </CardBody>
  </Card>
  );
};

GroupTable.propTypes = {
  title: PropTypes.string.isRequired,
  teams: PropTypes.arrayOf(
    PropTypes.shape({ name: PropTypes.string, p: PropTypes.number, pts: PropTypes.number, hl: PropTypes.bool }),
  ).isRequired,
};

export default GroupTable;
