import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import EntityForm from "../../dashboard/components/EntityForm";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import {
  selectCountries, selectLeagues, addLeague, removeLeague,
} from "../../../app/slices/dataSlice";

const GEO = "platform:configure";

/**
 * CRUD de ligas (jerarquía legacy mock: country → league → club).
 * Pendiente de migrar a la API real.
 */
const LeaguesAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const countries = useSelector(selectCountries);
  const leagues = useSelector(selectLeagues);
  const nameOfCountry = (id) => countries.find((c) => c.id === id)?.name || "—";

  return (
    <DashSection id="leagues" title={t("sections.leagues")} icon="clipboard-list">
      <Card><CardBody>
        <EntityForm
          submitLabel={t("actions.addLeague")}
          onSubmit={(v) => dispatch(addLeague(v))}
          fields={[
            { name: "name", label: "League", required: true, placeholder: "e.g. Botola Pro" },
            { name: "countryId", label: "Country", type: "select", required: true, options: countries.map((c) => ({ value: c.id, label: c.name })) },
            { name: "division", label: "Division", type: "number", placeholder: "1" },
          ]}
        />
      </CardBody></Card>
      <Card style={{ overflowX: "auto" }}>
        <EntityTable
          rows={leagues}
          onDelete={(r) => dispatch(removeLeague(r.id))}
          deletePermission={GEO}
          empty="No leagues yet."
          columns={[
            { key: "name", label: "League" },
            { key: "country", label: "Country", render: (r) => nameOfCountry(r.countryId) },
            { key: "division", label: "Div.", align: "center" },
          ]}
        />
      </Card>
    </DashSection>
  );
};

export default LeaguesAdmin;
