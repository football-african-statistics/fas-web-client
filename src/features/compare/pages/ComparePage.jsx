import { useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import { selectPlayers, selectClubs } from "../../../app/slices/dataSlice";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName } from "../../../lib/entityFormat";

/** Stats pseudo-deterministas a partir del id (mock, sin backend de stats). */
const mockStats = (p) => {
  const seed = (p?.id || "").split("").reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return {
    goals: seed % 23,
    assists: seed % 11,
    minutes: 800 + (seed % 40) * 30,
    rating: (6 + (seed % 30) / 10).toFixed(1),
  };
};

const Column = ({ player, club }) => {
  if (!player) return <div className="dash-empty">Select a player.</div>;
  const s = mockStats(player);
  return (
    <div>
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 40 }}>👤</div>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{player.name}</div>
        <div style={{ fontSize: 12, color: "var(--text3)" }}>{player.position} · #{player.number ?? "—"} · {club?.name || "—"}</div>
      </div>
      <div className="info-row"><span className="ik">Goals</span><span className="iv mn">{s.goals}</span></div>
      <div className="info-row"><span className="ik">Assists</span><span className="iv mn">{s.assists}</span></div>
      <div className="info-row"><span className="ik">Minutes</span><span className="iv mn">{s.minutes}</span></div>
      <div className="info-row"><span className="ik">Rating</span><span className="iv mn">{s.rating}</span></div>
    </div>
  );
};

/**
 * Comparador de jugadores. Consume la API real (`usePlayers`/`useTeams`) con
 * fallback al mock de `dataSlice` cuando la API no devuelve filas. Las stats
 * (goals/assists/…) siguen siendo mock: el backend aún no expone estadísticas.
 */
const ComparePage = () => {
  const { t } = useTranslation();
  const mockPlayers = useSelector(selectPlayers);
  const mockClubs = useSelector(selectClubs);
  const apiPlayers = usePlayers({ page: 1, limit: 100 });
  const apiTeams = useTeams({ page: 1, limit: 300 });

  const apiRows = apiPlayers.data?.items ?? [];
  const usingApi = apiRows.length > 0;

  const players = usingApi
    ? apiRows.map((p) => ({ id: p.id, name: fullName(p), position: p.position, number: p.shirtNumber, clubId: p.teamId }))
    : mockPlayers;
  const clubs = usingApi
    ? (apiTeams.data?.items ?? []).map((tm) => ({ id: tm.id, name: tm.name }))
    : mockClubs;

  const [a, setA] = useState("");
  const [b, setB] = useState("");

  const pa = players.find((p) => p.id === a) || players[0];
  const pb = players.find((p) => p.id === b) || players[1] || players[0];
  const clubOf = (p) => clubs.find((c) => c.id === p?.clubId) || null;

  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#0a0212 0%,#12041c 100%)" }}
        eyebrow={t("compare.eyebrow", "Compare")}
        title="⚖️ Player Comparison"
        subtitle={t("compare.sub", "Compare two players side by side.")}
      />
      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 720 }} className="grid-2">
          <Card><div style={{ padding: 16 }}>
            <select className="dash-select" value={pa?.id || ""} onChange={(e) => setA(e.target.value)} style={{ marginBottom: 14 }}>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Column player={pa} club={clubOf(pa)} />
          </div></Card>
          <Card><div style={{ padding: 16 }}>
            <select className="dash-select" value={pb?.id || ""} onChange={(e) => setB(e.target.value)} style={{ marginBottom: 14 }}>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Column player={pb} club={clubOf(pb)} />
          </div></Card>
        </div>
      </div>
    </div>
  );
};

export default ComparePage;
