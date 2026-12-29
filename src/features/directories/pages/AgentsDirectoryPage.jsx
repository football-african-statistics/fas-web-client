import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import PlanGate from "../../messaging/components/PlanGate";
import ContactButton from "../../messaging/components/ContactButton";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { selectAgents } from "../../../app/slices/dataSlice";
import { useSelector } from "react-redux";

const emailFor = (a) => (a.contact && a.contact.includes("@") ? a.contact : "") || "";

/**
 * Directorio público de agentes FIFA (FAS-033). Solo datos reales; si el
 * backend aún no expone agentes, muestra un estado vacío en lugar de datos
 * generados de ejemplo.
 */
const AgentsDirectoryPage = () => {
  const { t } = useTranslation();
  const agents = useSelector(selectAgents);

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("directories.agents", "Agents")}
        title={t("directories.agentsTitle", "FIFA Agents Directory")}
        subtitle={t("directories.agentsSub", "Licensed FIFA agents representing African players. Contact details for members.")}
      />
      <div className="wrap">
        <Card style={{ overflowX: "auto", maxWidth: 960 }}>
          <CardHead title={t("agent.directory", "Registered agents")} />
          <CardBody>
            {agents.length === 0 ? (
              <div className="dash-empty">
                {t("agent.empty", "No agents registered yet.")}
              </div>
            ) : (
              <table>
                <thead>
                  <tr><th>Name</th><th>Licence</th><th>Company</th><th>Country</th><th>Players</th><th className="r">Contact</th></tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 700 }}>{a.name}</td>
                      <td><span className="mn">{a.license}</span></td>
                      <td>{a.company}</td>
                      <td>{a.nationality || a.countryId || "—"}</td>
                      <td style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{a.players || "—"}</td>
                      <td className="r">
                        <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}>
                          <FavoriteStar kind="agent" refId={a.id} label={a.name} size={18} />
                          <ContactButton toEmail={emailFor(a)} toName={a.name} subject={`Agent enquiry: ${a.name}`} variant="o" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
        <div style={{ maxWidth: 480, marginTop: 16 }}>
          <PlanGate feature={t("planGate.agentContact", "agent contact details")}>
            <div style={{ fontSize: 12, color: "var(--text3)" }}>You have contact access on your current plan.</div>
          </PlanGate>
        </div>
      </div>
    </div>
  );
};

export default AgentsDirectoryPage;
