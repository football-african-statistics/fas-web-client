import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import MatchPicker from "./MatchPicker";
import { useMatchEvents, useCreateMatchEvent, useUpdateMatchEvent, useDeleteMatchEvent } from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { usePlayers } from "../../players/hooks/usePlayers";
import { MATCH_EVENT_TYPES } from "../api/matchesApi";
import { fullName } from "../../../lib/entityFormat";

const GEO = ["platform:configure", "editorial:access"];

/**
 * Panel admin de eventos de partido (goles, tarjetas, cambios). Se elige el
 * partido arriba; el formulario ofrece solo sus dos equipos y sus jugadores.
 * Los eventos se pueden editar y borrar (matchEventUpdate / matchEventDelete).
 */
const MatchEventsAdmin = () => {
  const { t } = useTranslation();
  const [match, setMatch] = useState(null);
  const events = useMatchEvents({ page: 1, limit: 1000 });
  const players = usePlayers({ page: 1, limit: 500 });
  const ctx = useMatchContext();
  const create = useCreateMatchEvent();
  const update = useUpdateMatchEvent();
  const remove = useDeleteMatchEvent();

  const toFormValues = useCallback((r) => ({
    teamId: r.teamId ?? "",
    eventType: r.eventType ?? "",
    minute: r.minute ?? "",
    addedTime: r.addedTime ?? "",
    playerId: r.playerId ?? "",
    secondaryPlayerId: r.secondaryPlayerId ?? "",
    notes: r.notes ?? "",
  }), []);

  const teamIds = match ? [match.homeTeamId, match.awayTeamId] : [];
  const teamOptions = teamIds.map((id) => ({ value: id, label: ctx.teamName(id) ?? id }));
  const matchPlayers = (players.data?.items ?? []).filter((p) => teamIds.includes(p.teamId));
  const playerOptions = matchPlayers.map((p) => ({ value: p.id, label: `${fullName(p)} (${ctx.teamName(p.teamId) ?? "—"})` }));
  const playerName = (id) => fullName((players.data?.items ?? []).find((p) => p.id === id)) || "—";

  const rows = match
    ? (events.data?.items ?? [])
      .filter((e) => e.matchId === match.id)
      .sort((a, b) => a.minute - b.minute)
    : [];

  return (
    <CrudPanel
      id="matchEvents"
      title={t("sections.matchEvents")}
      icon="pencil"
      permission={GEO}
      toolbar={<MatchPicker value={match?.id} onChange={setMatch} />}
      createLabel={t("actions.addMatchEvent", "Add event")}
      empty={match ? "No events for this match yet." : "Select a match to see and add its events."}
      rows={rows}
      loading={Boolean(match) && events.isLoading}
      loadError={events.isError ? events.error?.message : undefined}
      busy={create.isPending || update.isPending || remove.isPending || !match}
      fields={[
        { name: "teamId", label: "Team", type: "select", required: true, options: teamOptions, placeholder: "Select a team" },
        { name: "eventType", label: "Event", type: "select", required: true, options: MATCH_EVENT_TYPES.map((v) => ({ value: v, label: v })), placeholder: "Select an event" },
        { name: "minute", label: "Minute", type: "number", required: true, placeholder: "e.g. 67" },
        { name: "addedTime", label: "Added time", type: "number", placeholder: "e.g. 2" },
        { name: "playerId", label: "Player", type: "select", options: playerOptions, placeholder: "Select a player" },
        { name: "secondaryPlayerId", label: "Assist / player in", type: "select", options: playerOptions, placeholder: "Optional" },
        { name: "notes", label: "Notes", placeholder: "Optional" },
      ]}
      columns={[
        { key: "minute", label: "Min", align: "center", render: (r) => (r.addedTime ? `${r.minute}+${r.addedTime}'` : `${r.minute}'`) },
        { key: "eventType", label: "Event" },
        { key: "team", label: "Team", render: (r) => ctx.teamName(r.teamId) ?? "—" },
        { key: "player", label: "Player", render: (r) => (r.playerId ? playerName(r.playerId) : "—") },
        { key: "view", label: "", align: "right", render: (r) => <Link to={`/match-event/${r.id}`} className="blue" style={{ fontSize: 12 }}>View</Link> },
      ]}
      toFormValues={toFormValues}
      onCreate={(values) => create.mutateAsync({ ...values, matchId: match.id })}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default MatchEventsAdmin;
