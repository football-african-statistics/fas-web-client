import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName } from "../../../lib/entityFormat";

const LIMIT = 20;

/**
 * Directorio público de jugadores (API real, `usePlayers`). Cada fila enlaza
 * al panel de detalle en `/player/:id` (PlayerPage), siguiendo el patrón de
 * lista+detalle ya usado en /country y /match.
 */
const PlayersListPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const apiPlayers = usePlayers({ page, limit: LIMIT });
  const apiTeams = useTeams({ page: 1, limit: 300 });

  const rows = apiPlayers.data?.items ?? [];
  const meta = apiPlayers.data?.meta;
  const teamName = (teamId) => apiTeams.data?.items?.find((tm) => tm.id === teamId)?.name;

  return (
    <div>
      <PageHero
        eyebrow={t("nav.playersTitle", "Players")}
        title={`👤 ${t("nav.playersTitle", "Players")} Directory`}
        subtitle={t("nav.playersSub", "Search across 48,000+ profiles")}
      />
      <div className="wrap">
        <Card style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("pages.player.kFullName", "Full Name")}</th>
                <th>{t("pages.player.kPosition", "Position")}</th>
                <th>{t("pages.player.kNationality", "Nationality")}</th>
                <th>{t("pages.player.kContract", "Club")}</th>
                <th className="c">#</th>
                <th className="r">{t("pages.playersList.status", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/player/${p.id}`)}>
                  <td style={{ fontWeight: 700 }}>{fullName(p)}</td>
                  <td>{p.position || "—"}</td>
                  <td>{p.nationality || "—"}</td>
                  <td>{teamName(p.teamId) || t("pages.playersList.freeAgent", "Free agent")}</td>
                  <td className="c"><span className="mn">{p.shirtNumber ?? "—"}</span></td>
                  <td className="r">
                    <Badge variant={p.isActive ? "green" : "dim"}>
                      {p.isActive ? t("pages.playersList.active", "Active") : t("pages.playersList.inactive", "Inactive")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {apiPlayers.isLoading && rows.length === 0 && <div className="dash-empty">{t("pages.playersList.loading", "Loading…")}</div>}
          {rows.length === 0 && !apiPlayers.isLoading && <div className="dash-empty">{t("pages.playersList.empty", "No players listed yet.")}</div>}
        </Card>

        {meta && (meta.hasPreviousPage || meta.hasNextPage) && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 16 }}>
            <button type="button" className="btn-login" disabled={!meta.hasPreviousPage} onClick={() => setPage((p) => p - 1)}>
              {t("pages.playersList.prev", "Prev")}
            </button>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>
              {t("pages.playersList.pageOf", "Page {{page}} of {{total}}", { page: meta.page, total: meta.totalPages })}
            </span>
            <button type="button" className="btn-login" disabled={!meta.hasNextPage} onClick={() => setPage((p) => p + 1)}>
              {t("pages.playersList.next", "Next")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayersListPage;
