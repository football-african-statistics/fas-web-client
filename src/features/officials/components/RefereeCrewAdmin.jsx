import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import DashAction from "../../dashboard/components/DashAction";
import MatchPicker from "../../matches/components/MatchPicker";
import {
  useReferees,
  useMatchRefereeCrew,
  useAssignReferee,
  useRemoveRefereeAssignment,
  usePublishRefereeCrew,
} from "../hooks/useOfficials";
import { REFEREE_ROLES } from "../api/officialsApi";
import { fullName } from "../../../lib/entityFormat";

const GEO = ["platform:configure", "editorial:access"];

/**
 * Designación de la terna arbitral de un partido: se elige el partido, se
 * asigna un árbitro por rol (registrado o externo por nombre) y se publica.
 * Las designaciones no se editan: se quitan y se vuelven a crear.
 */
const RefereeCrewAdmin = () => {
  const { t } = useTranslation();
  const [match, setMatch] = useState(null);
  const [notice, setNotice] = useState(null);
  const referees = useReferees({ page: 1, limit: 300 });
  const crew = useMatchRefereeCrew(match?.id);
  const assign = useAssignReferee();
  const remove = useRemoveRefereeAssignment();
  const publish = usePublishRefereeCrew();

  const refereeOptions = (referees.data?.items ?? []).map((r) => ({ value: r.id, label: fullName(r) }));
  const rows = (crew.data ?? []).map((a) => ({ ...a, name: `${a.role} · ${a.refereeName ?? "—"}` }));

  const onPublish = async () => {
    setNotice(null);
    try {
      const count = await publish.mutateAsync(match.id);
      setNotice(`Published ${count} assignment(s).`);
    } catch (e) {
      setNotice(e.message);
    }
  };

  return (
    <CrudPanel
      id="refereeCrew"
      title={t("sections.refereeCrew")}
      icon="gavel"
      permission={GEO}
      toolbar={
        <>
          <MatchPicker value={match?.id} onChange={(m) => { setMatch(m); setNotice(null); }} />
          {notice && <div className="dash-empty" style={{ marginBottom: 12 }}>{notice}</div>}
        </>
      }
      headerActions={match && rows.length > 0 && (
        <DashAction permission={GEO} onClick={onPublish}>{t("actions.publishCrew", "Publish crew")}</DashAction>
      )}
      createLabel={t("actions.assignReferee", "Assign referee")}
      empty={match ? "No officials assigned yet." : "Select a match to manage its officials."}
      rows={rows}
      loading={Boolean(match) && crew.isLoading}
      loadError={crew.isError ? crew.error?.message : undefined}
      busy={assign.isPending || remove.isPending || publish.isPending || !match}
      editable={false}
      fields={[
        { name: "role", label: "Role", type: "select", required: true, options: REFEREE_ROLES.map((r) => ({ value: r, label: r })), placeholder: "Select a role" },
        { name: "refereeId", label: "Referee", type: "select", options: refereeOptions, placeholder: "Registered referee" },
        { name: "refereeName", label: "…or external name", placeholder: "e.g. J. Doe (if not registered)" },
      ]}
      columns={[
        { key: "role", label: "Role" },
        { key: "refereeName", label: "Official", render: (r) => r.refereeName ?? "—" },
        { key: "status", label: "Status", align: "center" },
      ]}
      toFormValues={() => ({})}
      onCreate={(values) => {
        if (!values.refereeId && !values.refereeName) {
          return Promise.reject(new Error("Pick a registered referee or type an external name."));
        }
        return assign.mutateAsync({ ...values, matchId: match.id });
      }}
      onUpdate={() => Promise.resolve()}
      onDelete={(id) => remove.mutateAsync({ id, matchId: match.id })}
    />
  );
};

export default RefereeCrewAdmin;
