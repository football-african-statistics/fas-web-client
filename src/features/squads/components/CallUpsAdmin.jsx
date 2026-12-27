import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import {
  useSquadCallUps,
  useCreateSquadCallUp,
  useAddSquadCallUpPlayer,
  useRemoveSquadCallUpPlayer,
  usePublishSquadCallUp,
} from "../hooks/useSquads";
import { fullName } from "../../../lib/entityFormat";
import { toDateInput } from "../../../lib/dateTime";

const GEO = ["platform:configure", "editorial:access"];
const COMPETITIONS = ["AFCON", "WC Qualifiers", "CHAN", "Friendly"];

/**
 * FAS-045 — Convocatorias de selección contra la API (squadCallUps). Se elige
 * la selección, se crea la convocatoria (borrador), se gestiona su lista de
 * jugadores y se publica. La API no expone edición ni borrado de la
 * convocatoria en sí: solo alta, jugadores y publicación.
 */
const CallUpsAdmin = () => {
  const { t } = useTranslation();
  const [teamId, setTeamId] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [pick, setPick] = useState({ playerId: "", shirtNumber: "", isCaptain: false });
  const [actionError, setActionError] = useState(null);

  const teams = useTeams({ page: 1, limit: 500 });
  const players = usePlayers({ page: 1, limit: 1000 });
  const callUps = useSquadCallUps(teamId);
  const create = useCreateSquadCallUp();
  const addPlayer = useAddSquadCallUpPlayer();
  const removePlayer = useRemoveSquadCallUpPlayer();
  const publish = usePublishSquadCallUp();

  const allTeams = teams.data?.items ?? [];
  const nationalTeams = allTeams.filter((tm) => tm.isNationalTeam);
  const teamOptions = nationalTeams.length ? nationalTeams : allTeams;
  const playerList = players.data?.items ?? [];
  const playerName = (id) => fullName(playerList.find((p) => p.id === id)) || id;
  const rows = callUps.data ?? [];
  const selected = rows.find((c) => c.id === selectedId) ?? null;
  const isDraft = (c) => !c.publishedAt;

  const guard = async (fn) => {
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e.message);
    }
  };

  const onPublish = (c) => guard(async () => {
    if (!window.confirm(`Publish "${c.title}"? It becomes visible on the national team page.`)) return;
    await publish.mutateAsync(c.id);
  });

  const onAdd = () => guard(async () => {
    await addPlayer.mutateAsync({
      callUpId: selected.id,
      playerId: pick.playerId,
      ...(pick.shirtNumber !== "" ? { shirtNumber: Number(pick.shirtNumber) } : {}),
      ...(pick.isCaptain ? { isCaptain: true } : {}),
    });
    setPick({ playerId: "", shirtNumber: "", isCaptain: false });
  });

  const onRemove = (row) => guard(() => removePlayer.mutateAsync({ callUpPlayerId: row.id, teamId }));

  const inCallUp = new Set((selected?.players ?? []).map((p) => p.playerId));

  return (
    <>
      <CrudPanel
        id="squads"
        title={t("sections.squads")}
        icon="flag"
        permission={GEO}
        toolbar={
          <div style={{ minWidth: 260, maxWidth: 360, marginBottom: 12 }}>
            <DashField label="National team">
              <select className="dash-select" aria-label="National team" value={teamId} onChange={(e) => { setTeamId(e.target.value); setSelectedId(null); }}>
                <option value="">{teamOptions.length ? "Select a team" : "No teams yet"}</option>
                {teamOptions.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
              </select>
            </DashField>
          </div>
        }
        createLabel={t("actions.createCallUp", "Create call-up")}
        empty={teamId ? "No call-ups for this team yet — create one above." : "Select a national team to see and create its call-ups."}
        rows={rows}
        loading={Boolean(teamId) && callUps.isLoading}
        loadError={callUps.isError ? callUps.error?.message : undefined}
        busy={create.isPending || !teamId}
        editable={false}
        fields={[
          { name: "title", label: "Title", required: true, placeholder: "e.g. AFCON 2027 — final squad" },
          { name: "competition", label: "Competition", type: "select", options: COMPETITIONS.map((c) => ({ value: c, label: c })), placeholder: "Optional" },
          { name: "windowStart", label: "Window start", type: "date" },
          { name: "windowEnd", label: "Window end", type: "date" },
        ]}
        columns={[
          { key: "title", label: "Call-up", render: (r) => <b>{r.title}</b> },
          { key: "competition", label: "Competition", render: (r) => r.competition || "—" },
          { key: "window", label: "Window", render: (r) => <span className="mn">{toDateInput(r.windowStart) || "—"} → {toDateInput(r.windowEnd) || "—"}</span> },
          { key: "players", label: "Players", align: "center", render: (r) => r.players.length },
          { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={isDraft(r) ? "gold" : "green"}>{isDraft(r) ? "Draft" : "Published"}</Badge> },
          { key: "manage", label: "", align: "right", render: (r) => (
            <span style={{ display: "inline-flex", gap: 6 }}>
              <DashAction permission={GEO} variant="o" onClick={() => setSelectedId(r.id === selectedId ? null : r.id)}>
                {r.id === selectedId ? "Close" : "Players"}
              </DashAction>
              {isDraft(r) && (
                <DashAction permission={GEO} disabled={publish.isPending} onClick={() => onPublish(r)}>Publish</DashAction>
              )}
            </span>
          ) },
        ]}
        toFormValues={() => ({})}
        onCreate={(values) => create.mutateAsync({ ...values, teamId })}
        onUpdate={() => Promise.resolve()}
      />

      {actionError && (
        <div className="wrap" style={{ paddingTop: 0 }}>
          <div role="alert" style={{ padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>{actionError}</div>
        </div>
      )}

      {selected && (
        <div className="wrap" style={{ paddingTop: 0 }}>
          <Card>
            <CardHead title={`${selected.title} — ${selected.players.length} player(s)`} />
            <CardBody>
              <div className="dash-form">
                <DashField label="Player">
                  <select className="dash-select" aria-label="Player to call up" value={pick.playerId} onChange={(e) => setPick({ ...pick, playerId: e.target.value })}>
                    <option value="">Select a player</option>
                    {playerList.filter((p) => !inCallUp.has(p.id)).map((p) => <option key={p.id} value={p.id}>{fullName(p)}{p.position ? ` · ${p.position}` : ""}</option>)}
                  </select>
                </DashField>
                <DashField label="Shirt number">
                  <input type="number" className="dash-input" aria-label="Shirt number" value={pick.shirtNumber} onChange={(e) => setPick({ ...pick, shirtNumber: e.target.value })} />
                </DashField>
                <DashField label="Captain">
                  <input type="checkbox" aria-label="Captain" checked={pick.isCaptain} onChange={(e) => setPick({ ...pick, isCaptain: e.target.checked })} />
                </DashField>
                <div>
                  <DashAction type="button" permission={GEO} disabled={!pick.playerId || addPlayer.isPending} onClick={onAdd}>
                    {t("actions.addToCallUp", "Add to call-up")}
                  </DashAction>
                </div>
              </div>
            </CardBody>
            {selected.players.length === 0 ? (
              <div className="dash-empty">No players called up yet.</div>
            ) : (
              <table>
                <thead><tr><th className="c">#</th><th>Player</th><th className="c">Captain</th><th className="r">Actions</th></tr></thead>
                <tbody>
                  {[...selected.players].sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)).map((row) => (
                    <tr key={row.id}>
                      <td className="c mn">{row.shirtNumber ?? "—"}</td>
                      <td>{playerName(row.playerId)}</td>
                      <td className="c">{row.isCaptain ? <Badge variant="gold">C</Badge> : ""}</td>
                      <td className="r">
                        <DashAction permission={GEO} variant="r" disabled={removePlayer.isPending} onClick={() => onRemove(row)}>Remove</DashAction>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </>
  );
};

export default CallUpsAdmin;
