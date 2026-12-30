import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import MatchPicker from "./MatchPicker";
import Badge from "../../../components/atoms/Badge";
import {
  useMatchLineups,
  useCreateMatchLineup,
  useUpdateMatchLineup,
  useDeleteMatchLineup,
} from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { usePlayers } from "../../players/hooks/usePlayers";
import { LINEUP_ROLES } from "../api/matchesApi";
import { fullName } from "../../../lib/entityFormat";

const GEO = ["platform:configure", "editorial:access"];

/**
 * Panel admin de alineaciones (matchLineups + Create/Update/Delete). Se elige
 * el partido arriba; el formulario ofrece solo sus dos equipos y sus jugadores.
 * Para jugadores sin ficha se puede indicar solo el nombre (`playerName`).
 */
const MatchLineupsAdmin = () => {
  const { t } = useTranslation();
  const [match, setMatch] = useState(null);
  const lineups = useMatchLineups(match?.id);
  const players = usePlayers({ page: 1, limit: 1000 });
  const ctx = useMatchContext();
  const create = useCreateMatchLineup();
  const update = useUpdateMatchLineup();
  const remove = useDeleteMatchLineup();

  const teamIds = match ? [match.homeTeamId, match.awayTeamId] : [];
  const teamOptions = teamIds.map((id) => ({ value: id, label: ctx.teamName(id) ?? id }));
  const playerItems = players.data?.items ?? [];
  const playerOptions = playerItems
    .filter((p) => teamIds.includes(p.teamId))
    .map((p) => ({ value: p.id, label: `${fullName(p)} (${ctx.teamName(p.teamId) ?? "—"})` }));
  const playerName = (r) => (r.playerId ? fullName(playerItems.find((p) => p.id === r.playerId)) : "") || r.playerName || "—";

  const rows = [...(lineups.data ?? [])]
    .map((r) => ({ ...r, name: playerName(r) }))
    .sort((a, b) =>
      String(a.teamId).localeCompare(String(b.teamId))
      || String(a.role).localeCompare(String(b.role))
      || (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));

  const toFormValues = useCallback((r) => ({
    teamId: r.teamId ?? "",
    playerId: r.playerId ?? "",
    playerName: r.playerName ?? "",
    role: r.role ?? "",
    shirtNumber: r.shirtNumber ?? "",
    isCaptain: r.isCaptain === undefined ? "" : String(r.isCaptain),
    isGoalkeeper: r.isGoalkeeper === undefined ? "" : String(r.isGoalkeeper),
  }), []);

  return (
    <CrudPanel
      id="matchLineups"
      title={t("sections.matchLineups")}
      icon="clipboard-list"
      permission={GEO}
      toolbar={<MatchPicker value={match?.id} onChange={setMatch} />}
      createLabel={t("actions.addToLineup", "Add to lineup")}
      empty={match ? "No lineup for this match yet." : "Select a match to see and edit its lineups."}
      rows={rows}
      loading={Boolean(match) && lineups.isLoading}
      loadError={lineups.isError ? lineups.error?.message : undefined}
      busy={create.isPending || update.isPending || remove.isPending || !match}
      fields={[
        { name: "teamId", label: "Team", type: "select", required: true, options: teamOptions, placeholder: "Select a team" },
        { name: "playerId", label: "Player", type: "select", options: playerOptions, placeholder: "Select a player" },
        { name: "playerName", label: "Name (no profile)", placeholder: "Only if the player has no profile" },
        { name: "role", label: "Role", type: "select", required: true, options: LINEUP_ROLES.map((v) => ({ value: v, label: v })), placeholder: "Starter or substitute" },
        { name: "shirtNumber", label: "Shirt number", type: "number", placeholder: "e.g. 9" },
        { name: "isCaptain", label: "Captain", type: "boolean", placeholder: "Select" },
        { name: "isGoalkeeper", label: "Goalkeeper", type: "boolean", placeholder: "Select" },
      ]}
      columns={[
        { key: "team", label: "Team", render: (r) => ctx.teamName(r.teamId) ?? "—" },
        { key: "shirtNumber", label: "#", align: "center", render: (r) => r.shirtNumber ?? "—" },
        { key: "name", label: "Player", render: (r) => (
          <span>
            {r.name}
            {r.isCaptain && <> <Badge variant="gold">C</Badge></>}
            {r.isGoalkeeper && <> <Badge variant="dim">GK</Badge></>}
          </span>
        ) },
        { key: "role", label: "Role", align: "center", render: (r) => <Badge variant={r.role === "STARTER" ? "green" : "dim"}>{r.role}</Badge> },
      ]}
      toFormValues={toFormValues}
      onCreate={(values) => create.mutateAsync({ ...values, matchId: match.id })}
      onUpdate={(id, values) => update.mutateAsync({ id, matchId: match.id, input: values })}
      onDelete={(id) => remove.mutateAsync({ id, matchId: match.id })}
    />
  );
};

export default MatchLineupsAdmin;
