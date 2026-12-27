import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import EntityForm from "../../dashboard/components/EntityForm";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import {
  selectLeagues, selectClubs, addClub, removeClub,
} from "../../../app/slices/dataSlice";

const GEO = "platform:configure";

/**
 * CRUD de clubes (jerarquía legacy mock: league → club).
 * Pendiente de migrar a la API real.
 */
const ClubsAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const leagues = useSelector(selectLeagues);
  const clubs = useSelector(selectClubs);
  const nameOfLeague = (id) => leagues.find((l) => l.id === id)?.name || "—";

  return (
    <DashSection id="clubs" title={t("sections.clubs")} icon="building-2">
      <Card><CardBody>
        <EntityForm
          submitLabel={t("actions.addClub")}
          onSubmit={(v) => dispatch(addClub(v))}
          fields={[
            { name: "name", label: "Club", required: true, placeholder: "e.g. Wydad AC" },
            { name: "leagueId", label: "League", type: "select", required: true, options: leagues.map((l) => ({ value: l.id, label: l.name })) },
            { name: "crest", label: "Crest (emoji)", placeholder: "🛡" },
            { name: "ownerEmail", label: "Club account (email)", type: "email", placeholder: "optional" },
            { name: "coachEmail", label: "Coach account (email)", type: "email", placeholder: "optional" },
          ]}
        />
      </CardBody></Card>
      <Card style={{ overflowX: "auto" }}>
        <EntityTable
          rows={clubs}
          onDelete={(r) => dispatch(removeClub(r.id))}
          deletePermission={GEO}
          empty="No clubs yet."
          columns={[
            { key: "name", label: "Club", render: (r) => <span>{r.crest} {r.name}</span> },
            { key: "league", label: "League", render: (r) => nameOfLeague(r.leagueId) },
            { key: "ownerEmail", label: "Owner", render: (r) => <span className="mn">{r.ownerEmail || "—"}</span> },
          ]}
        />
      </Card>
    </DashSection>
  );
};

export default ClubsAdmin;
