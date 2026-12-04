import { useSelector } from "react-redux";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { matchesCountry } from "../../country/data/fifaCodes";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { Link } from "react-router-dom";
import { CountryPicker, CountryGrid, Flag } from "../../country/components/CountryBrowse";
import Badge from "../../../components/atoms/Badge";
import { agentsOf, agentCounts, agentPath } from "../data/mockAgents";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import PlanGate from "../../messaging/components/PlanGate";
import ContactButton from "../../messaging/components/ContactButton";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { selectAgents, selectCountries } from "../../../app/slices/dataSlice";

const emailFor = (a) => (a.contact && a.contact.includes("@") ? a.contact : `${(a.name || "agent").toLowerCase().replace(/[^a-z]+/g, ".")}@agent.fas`);

/** Directorio público de agentes FIFA (FAS-033). Contacto solo para miembros. */
const AgentsDirectoryPage = () => {
  const { t } = useTranslation();
  const allAgents = useSelector(selectAgents);
  const countries = useSelector(selectCountries);
  const [iso, setIso] = useCountryFilter();
  const selected = iso ? AFRICA_COUNTRIES[iso] : null;
  const agents = allAgents.filter((a) => !selected
    || String(a.countryId ?? "").toUpperCase() === iso
    || matchesCountry(a.nationality, iso, selected.name));
  const countryName = (cid) => countries.find((c) => c.id === cid)?.name || "—";

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("directories.agents", "Agents")}
        title="🤝 FIFA Agents Directory"
        subtitle={t("directories.agentsSub", "Licensed FIFA agents representing African players. Contact details for members.")}
      />
      <div className="wrap">
        <div style={{ marginBottom: 12 }}>
          <CountryPicker value={iso} onChange={setIso} counts={agentCounts} />
        </div>
        <Card style={{ overflowX: "auto", marginBottom: 14 }}>
          <CardHead
            title={selected
              ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Flag iso={iso} /> {t("agent.byCountryOf", { country: selected.name, defaultValue: "FIFA agents · {{country}}" })}</span>
              : t("agent.byCountry", "FIFA agents by country")}
            right={selected ? <Badge variant="green">{agentCounts[iso]}</Badge> : null}
          />
          {!selected ? <CardBody><CountryGrid counts={agentCounts} unit={t("agent.unit", "agents")} onPick={setIso} /></CardBody> : (
            <table>
              <thead><tr><th>{t("browse.name", "Name")}</th><th>{t("agent.agency", "Agency")}</th><th>{t("agent.licence", "FIFA licence")}</th><th>{t("agent.base", "Based in")}</th><th className="c">{t("agent.clientsShort", "Players")}</th><th>{t("agent.languages", "Languages")}</th></tr></thead>
              <tbody>
                {agentsOf(iso).map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 700 }}><Link to={agentPath(iso, a.id)} style={{ color: "var(--text)" }}>{a.name}</Link></td>
                    <td>{a.agency}</td>
                    <td><span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{a.licence}</span></td>
                    <td>{a.city}</td>
                    <td className="c"><span className="mn">{a.clients}</span></td>
                    <td style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{a.languages.map((l) => t(`agent.lang.${l}`, l)).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        {agents.length > 0 && (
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
        </Card>
        )}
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
