import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import StatusMessage from "../../../components/molecules/StatusMessage";
import Icon from "../../../components/atoms/Icon";
import { Flag } from "../../country/components/CountryBrowse";
import { nationalityName } from "../../../lib/nationality";
import { useAgentContacts, useContactAccess, useAgent } from "../hooks/useAgents";

const STATUS_VARIANT = { LICENSED: "green", SUSPENDED: "gold", EXPIRED: "dim", PENDING: "blue" };

/**
 * Ficha pública de un agente FIFA (FP-79). El contacto solo se consulta y
 * muestra si el plan del miembro incluye acceso a contactos.
 */
const AgentPage = () => {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const agentQuery = useAgent(id);
  const agent = agentQuery.data;
  const { hasContactAccess } = useContactAccess();
  const contactsQuery = useAgentContacts(agent ? [agent.id] : [], { enabled: Boolean(agent) && hasContactAccess });
  const contact = contactsQuery.data?.find((c) => c.agentId === agent?.id) ?? null;

  if (agentQuery.isLoading) {
    return <div className="wrap"><div className="dash-empty">{t("agent.loading", "Loading agents…")}</div></div>;
  }

  if (!agent) {
    return <div className="wrap"><StatusMessage kind="notFound" title={t("agent.notFound", "Agent not found.")} /></div>;
  }

  const natName = nationalityName(agent.nationality, lang) || agent.nationality || "—";
  const countryName = nationalityName(agent.countryCode, lang) || agent.countryCode || "—";

  return (
    <div className="wrap">
      <div style={{ marginBottom: 12 }}>
        <Link to={`/agents?country=${agent.countryCode}`} className="f-link">
          ← {t("agent.backToDirectory", "All agents")}
        </Link>
      </div>
      <Card>
        <CardHead
          title={agent.name}
          right={<Badge variant={STATUS_VARIANT[agent.licenseStatus] || "dim"}>{t(`agent.status.${agent.licenseStatus}`, { defaultValue: agent.licenseStatus })}</Badge>}
        />
        <CardBody>
          <InfoList rows={[
            { k: t("agent.licence", "FIFA licence"), v: agent.licenseNumber || "—" },
            { k: t("agent.company", "Company"), v: agent.company || "—" },
            { k: t("agent.nationality", "Nationality"), v: <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Flag iso={agent.nationality} />{natName}</span> },
            { k: t("agent.country", "Country"), v: <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Flag iso={agent.countryCode} />{countryName}</span> },
          ]} />
        </CardBody>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <CardHead title={t("agent.contact", "Contact")} />
        <CardBody>
          {hasContactAccess ? (
            contact?.email || contact?.phone ? (
              <InfoList rows={[
                { k: t("agent.email", "Email"), v: contact.email ? <a href={`mailto:${contact.email}`} style={{ color: "var(--blue)" }}>{contact.email}</a> : "—" },
                { k: t("agent.phone", "Phone"), v: contact.phone || "—" },
              ]} />
            ) : (
              <div className="dash-empty">{t("agent.noContact", "No contact details available.")}</div>
            )
          ) : (
            <div className="dash-empty" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Icon name="lock" size={14} />
              <span>{t("agent.contactLocked", "Contact details are available on plans with contact access.")}</span>
              <Link to="/membership" style={{ color: "var(--green)", fontWeight: 700 }}>
                {t("agent.unlockContact", "View plans")}
              </Link>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};

export default AgentPage;
