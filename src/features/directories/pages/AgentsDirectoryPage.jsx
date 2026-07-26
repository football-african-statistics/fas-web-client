import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import PlanGate from "../../messaging/components/PlanGate";
import ContactButton from "../../messaging/components/ContactButton";
import FollowButton from "../../favorites/components/FollowButton";
import { selectAgents, selectCountries } from "../../../app/slices/dataSlice";

const emailFor = (a) => (a.contact && a.contact.includes("@") ? a.contact : `${(a.name || "agent").toLowerCase().replace(/[^a-z]+/g, ".")}@agent.fas`);

/** Directorio público de agentes FIFA (FAS-033). Contacto solo para miembros. */
const AgentsDirectoryPage = () => {
  const { t } = useTranslation();
  const agents = useSelector(selectAgents);
  const countries = useSelector(selectCountries);
  const countryName = (cid) => countries.find((c) => c.id === cid)?.name || "—";

  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#02120a 0%,#04180e 100%)" }}
        eyebrow={t("directories.agents", "Agents")}
        title="🤝 FIFA Agents Directory"
        subtitle={t("directories.agentsSub", "Licensed FIFA agents representing African players. Contact details for members.")}
      />
      <div className="wrap">
        <Card style={{ overflowX: "auto", maxWidth: 960 }}>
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
                  <td>{countryName(a.countryId)}</td>
                  <td style={{ fontSize: 11, color: "var(--text2)" }}>{a.players || "—"}</td>
                  <td className="r">
                    <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}>
                      <FollowButton kind="agent" refId={a.id} label={a.name} />
                      <ContactButton toEmail={emailFor(a)} toName={a.name} subject={`Agent enquiry: ${a.name}`} variant="o" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {agents.length === 0 && <div className="dash-empty">No agents listed yet.</div>}
        </Card>
        <div style={{ maxWidth: 480, marginTop: 16 }}>
          <PlanGate feature="agent contact details">
            <div style={{ fontSize: 12, color: "var(--text3)" }}>You have contact access on your current plan.</div>
          </PlanGate>
        </div>
      </div>
    </div>
  );
};

export default AgentsDirectoryPage;
