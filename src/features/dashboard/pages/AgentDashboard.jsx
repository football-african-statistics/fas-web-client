import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import EntityForm from "../components/EntityForm";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectPlayers, selectClubs, selectClients, addClient, removeClient } from "../../../app/slices/dataSlice";

/** Agent panel: represent players as clients (linked from the platform roster). */
const AgentDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const players = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);
  const clients = useSelector(selectClients);

  const clubName = (clubId) => clubs.find((c) => c.id === clubId)?.name || "Free agent";
  const myClients = clients
    .filter((c) => c.agentEmail === user?.email)
    .map((c) => ({ ...c, player: players.find((p) => p.id === c.playerId) }))
    .filter((c) => c.player);

  const representedIds = new Set(myClients.map((c) => c.playerId));
  const available = players.filter((p) => !representedIds.has(p.id));

  return (
    <>
      <DashboardTopbar title={t("dash.titles.agent")} subtitle={`${user?.name} · ${user?.org}`} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={[
          { value: myClients.length, label: t("sections.clients") },
          { value: "5", label: t("sections.offers"), variant: "gold" },
          { value: "2", label: t("sections.deals"), variant: "green" },
          { value: "€12M", label: "Portfolio", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            <Badge variant="green">FIFA Licensed</Badge><Badge variant="gold">Pro tier</Badge>
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="clients" title={t("sections.clients")} icon="briefcase">
        <Card><CardBody>
          <EntityForm
            submitLabel={t("actions.representPlayer")}
            onSubmit={(v) => dispatch(addClient({ agentEmail: user.email, playerId: v.playerId }))}
            fields={[
              { name: "playerId", label: "Player", type: "select", required: true,
                options: available.map((p) => ({ value: p.id, label: `${p.name} — ${clubName(p.clubId)}` })) },
            ]}
          />
        </CardBody></Card>
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={myClients}
            onDelete={(r) => dispatch(removeClient(r.id))}
            deletePermission="clients:manage"
            empty="No clients yet — represent a player above."
            columns={[
              { key: "name", label: "Player", render: (r) => r.player.name },
              { key: "position", label: "Pos", align: "center", render: (r) => r.player.position },
              { key: "club", label: "Club", render: (r) => clubName(r.player.clubId) },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="offers" title={t("sections.offers")} icon="inbox"
        actions={<DashAction permission="offers:manage">{t("actions.newOffer")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Al Ahly → S. Diallo"><Badge variant="gold">Reviewing</Badge></DashInfoRow>
          <DashInfoRow label="Espérance → K. Mensah"><Badge variant="blue">Sent</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="transfers" title={t("sections.deals")} icon="repeat-2"
        actions={<DashAction permission="transfers:manage" variant="o">{t("actions.trackDeal")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>2 deals in due diligence · €4.2M combined commission pipeline.</CardBody></Card>
      </DashSection>

      <DashSection id="analytics" title={t("sections.marketWatch")} icon="trending-up"
        actions={<DashAction permission="analytics:view" variant="o">{t("actions.openMarket")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>Rising values: 8 tracked players · 3 above target price.</CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Agents · €150/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default AgentDashboard;
