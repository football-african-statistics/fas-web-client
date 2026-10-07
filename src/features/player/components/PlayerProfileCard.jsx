import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import InfoList from "../../../components/molecules/InfoList";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { nationalityName } from "../../../lib/nationality";

const POS_LABEL = { GK: "Goalkeeper", DF: "Defender", MF: "Midfielder", FW: "Forward" };

/**
 * Caja "Perfil" de un jugador, con los campos y el orden comunes a todas las
 * fichas (jugador de liga y convocado de selección). `p`: { firstName,
 * lastName, born, age, birthPlace, nat, otherNats[], seniorCaps, youthCaps,
 * pos, position, no, height, weight, foot, contractUntil, married, children,
 * previousClubs[], email, phone }; `agent`: { name, to } o null. Lo que no se
 * sabe sale como "—" (estado civil, hijos y segunda nacionalidad nunca se inventan).
 */
const PlayerProfileCard = ({ p, agent }) => {
  const { t, i18n } = useTranslation();
  const dash = (v) => (v == null || v === "" ? "—" : v);
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHead title={t("coach.profile", "Profile")} />
      <CardBody>
        <InfoList rows={[
          { k: t("player.firstName", "Name"), v: dash(p.firstName) },
          { k: t("player.lastName", "Surname"), v: dash(p.lastName) },
          { k: t("player.dateOfBirth", "Date of birth"), v: p.born ? `${formatDayMonthYear(p.born)}${p.age != null ? ` (${t("coach.age", { count: p.age, defaultValue: "{{count}} years old" })})` : ""}` : "—" },
          { k: t("coach.birthPlace", "Place of birth"), v: dash(p.birthPlace) },
          { k: t("browse.nationality", "Nationality"), v: dash(nationalityName(p.nat, i18n.language)) },
          { k: t("player.secondNationality", "Second nationality"), v: p.otherNats?.length ? p.otherNats.map((c) => nationalityName(c, i18n.language)).join(", ") : "—" },
          { k: t("player.seniorCaps", "Senior international caps"), v: dash(p.seniorCaps) },
          { k: t("player.youthCaps", "Youth international caps"), v: dash(p.youthCaps) },
          { k: t("player.positionLabel", "Position"), v: p.pos ? t(`player.pos.${p.pos}`, POS_LABEL[p.pos] ?? p.pos) : dash(p.position) },
          { k: t("player.shirtNumber", "Shirt number"), v: dash(p.no) },
          { k: t("player.height", "Height"), v: p.height ? `${(p.height / 100).toFixed(2)} m` : "—" },
          { k: t("player.weight", "Weight"), v: p.weight ? `${p.weight} kg` : "—" },
          { k: t("player.foot", "Preferred foot"), v: p.foot ? t(`player.feet.${p.foot}`, p.foot) : "—" },
          { k: t("player.contractLabel", "Contract"), v: p.contractUntil ? t("player.contractUntilValue", { year: p.contractUntil, defaultValue: "Until {{year}}" }) : "—" },
          { k: t("player.agentLabel", "Representative / Agent"), v: agent ? <Link to={agent.to} style={{ color: "var(--blue)" }}>{agent.name}</Link> : "—" },
          { k: t("player.maritalStatus", "Marital status"), v: p.married ? t("player.married", "Married") : "—" },
          { k: t("player.childrenLabel", "Children"), v: dash(p.children) },
          { k: t("player.previousClubs", "Previous clubs"), v: p.previousClubs?.length ? p.previousClubs.join(", ") : "—" },
          { k: t("player.emailLabel", "Email"), v: p.email ? <span style={{ wordBreak: "break-all" }}>{p.email}</span> : "—" },
          { k: t("player.mobile", "Mobile phone"), v: p.phone ? <span className="mn">{p.phone}</span> : "—" },
        ]} />
      </CardBody>
    </Card>
  );
};
PlayerProfileCard.propTypes = {
  p: PropTypes.object.isRequired,
  agent: PropTypes.shape({ name: PropTypes.string.isRequired, to: PropTypes.string.isRequired }),
};

export default PlayerProfileCard;
