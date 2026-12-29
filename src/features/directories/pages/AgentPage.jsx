import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { selectAgents } from "../../../app/slices/dataSlice";

/**
 * Ficha de agente. Solo datos reales del backend (dataSlice agents); si el
 * backend no tiene agentes todavía, muestra "no encontrado".
 */
const AgentPage = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const agents = useSelector(selectAgents);
  const agent = agents.find((a) => a.id === id);

  if (!agent) return <div className="wrap"><StatusMessage kind="notFound" title={t("agent.notFound", "Agent not found.")} /></div>;

  return (
    <div className="wrap">
      <Card>
        <CardHead title={agent.name} right={agent.license ? <Badge variant="gold">{agent.license}</Badge> : null} />
        <CardBody>
          <InfoList rows={[
            { k: t("agent.agency", "Agency"), v: agent.company || "—" },
            { k: t("agent.base", "Based in"), v: agent.countryId || "—" },
            { k: t("agent.clientsShort", "Players"), v: agent.players || "—" },
            { k: t("agent.contact", "Contact"), v: agent.contact || "—" },
          ]} />
        </CardBody>
      </Card>
    </div>
  );
};

export default AgentPage;
