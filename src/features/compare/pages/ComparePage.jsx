import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import PlayerTile from "../../country/components/PlayerTile";
import ClubCrest from "../../country/components/ClubCrest";
import { useValuedPlayers } from "../../marketValue/data/marketValue";
import { formatEuros } from "../../country/data/clubProfile";
import { findClub, clubSlug } from "../../country/data/countryLeagues";
import { useLeagueStats } from "../../country/hooks/useClubMatches";
import { playerPhotoUrl, playerPhotoByName } from "../../player/data/playerPhotos";
import { FIFA_CODES } from "../../country/data/fifaCodes";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { matchScore } from "../../search/data/searchIndex";
import ShareButton from "../../../components/atoms/ShareButton";

/** Estadísticas de temporada de un jugador de liga (las mismas de su ficha), o null. */
const useSeasonStats = (player) => {
  const club = player?.clubIso ? findClub(player.clubIso, clubSlug(player.club)) : null;
  const { players, isLoading } = useLeagueStats(club ? player.clubIso : null, club?.league ?? null);
  const row = club ? players.find((p) => p.club === club.name && p.name === player.name) ?? null : null;
  return { row, isLoading: Boolean(club) && isLoading };
};

/** Buscador de un jugador entre todos los de FAS (plantillas, API y extranjero). */
const PlayerPicker = ({ all, value, onPick, label }) => {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const term = q.trim();
  // Sin tildes y por palabras ("solomon agbasi", "agbasi"); el nombre exacto primero.
  const hits = term.length >= 2
    ? all.map((p) => [p, matchScore(p.name, term)]).filter(([, s]) => s > 0).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([p]) => p)
    : [];
  return (
    <div style={{ marginBottom: 12, position: "relative" }}>
      <input
        className="dash-input"
        aria-label={label}
        placeholder={t("compare.search", "Search a player…")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {hits.length > 0 && (
        <div className="card" style={{ position: "absolute", zIndex: 5, left: 0, right: 0, marginTop: 4, padding: 4 }}>
          {hits.map((p) => (
            <button
              key={p.key}
              type="button"
              className="dash-btn dash-btn-o"
              style={{ display: "flex", width: "100%", justifyContent: "space-between", gap: 8, marginBottom: 2, border: "none", background: p.key === value ? "var(--bg3)" : "transparent" }}
              onClick={() => { onPick(p.key); setQ(""); }}
            >
              <span style={{ fontWeight: 700 }}>{p.name}</span>
              <span style={{ color: "var(--text3)", fontSize: "var(--fs-sm)" }}>{p.club ?? "—"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
PlayerPicker.propTypes = { all: PropTypes.array.isRequired, value: PropTypes.string, onPick: PropTypes.func.isRequired, label: PropTypes.string.isRequired };

/** Columna de un jugador: mosaico (foto, dorsal, posición, valor) y club. */
const PlayerColumn = ({ player }) => {
  const photo = player.clubIso ? playerPhotoUrl(player.clubIso, player.club, player.name) : null;
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 8 }}>
      <div style={{ width: 150 }}>
        <PlayerTile
          p={{ name: player.name, pos: player.pos, nat: FIFA_CODES[player.nation] ?? player.nat ?? null }}
          to={player.path}
          photo={photo ?? playerPhotoByName(player.name)?.url ?? undefined}
          value={formatEuros(player.value)}
        />
      </div>
      {player.club && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--fs-sm)", color: "var(--text2)" }}>
          {player.clubIso && <ClubCrest iso={player.clubIso} name={player.club} size={16} />}{player.club}
        </span>
      )}
    </div>
  );
};
PlayerColumn.propTypes = { player: PropTypes.object.isRequired };

/**
 * Comparar (`/compare`): dos jugadores cualesquiera de FAS frente a frente,
 * con el mosaico de las plantillas y sus estadísticas de temporada (las mismas
 * de su ficha). El mejor valor de cada fila va en verde. `?a=&b=` fija los
 * jugadores (clave de useValuedPlayers).
 */
const ComparePage = () => {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const valued = useValuedPlayers();
  const all = valued.data ?? [];
  const byKey = new Map(all.map((p) => [p.key, p]));
  // Por defecto, los dos jugadores de más valor de las ligas africanas.
  const league = all.filter((p) => !p.abroad);
  // `?a=`/`?b=`: clave del jugador o, si no lo es, su nombre (el que mejor coincida).
  const resolve = (v) => {
    if (!v) return null;
    if (byKey.has(v)) return byKey.get(v);
    const best = all.map((p) => [p, matchScore(p.name, v)]).filter(([, s]) => s >= 3).sort((x, y) => y[1] - x[1])[0];
    return best?.[0] ?? null;
  };
  const a = resolve(params.get("a")) ?? league[0] ?? null;
  const b = resolve(params.get("b")) ?? league.find((p) => p.key !== a?.key) ?? null;
  const sa = useSeasonStats(a);
  const sb = useSeasonStats(b);
  const pick = (side) => (key) => setParams({ a: side === "a" ? key : a?.key ?? "", b: side === "b" ? key : b?.key ?? "" }, { replace: true });
  // La URL lleva siempre la clave de los dos jugadores que se ven (también los de
  // por defecto o los pedidos por nombre): un enlace compartido abre la misma comparativa.
  const urlA = params.get("a"), urlB = params.get("b");
  useEffect(() => {
    if (a && b && (urlA !== a.key || urlB !== b.key)) setParams({ a: a.key, b: b.key }, { replace: true });
  }, [a, b, urlA, urlB, setParams]);

  const num = (n) => (n == null ? null : Number(n));
  const rows = [
    { k: t("compare.value", "Market value"), a: a?.value, b: b?.value, fmt: formatEuros },
    { k: t("compare.apps", "Appearances"), a: num(sa.row?.apps), b: num(sb.row?.apps) },
    { k: t("compare.minutes", "Minutes"), a: num(sa.row?.minutes), b: num(sb.row?.minutes), fmt: (n) => `${n.toLocaleString(i18n.language)}'` },
    { k: t("compare.goals", "Goals"), a: num(sa.row?.goals), b: num(sb.row?.goals) },
    { k: t("compare.assists", "Assists"), a: num(sa.row?.assists), b: num(sb.row?.assists) },
    { k: t("compare.rating", "Average rating"), a: num(sa.row?.rating), b: num(sb.row?.rating), fmt: (n) => n.toFixed(2) },
    { k: t("compare.cards", "Cards (yellow · red)"), a: sa.row ? `${sa.row.yellow} · ${sa.row.red}` : null, b: sb.row ? `${sb.row.yellow} · ${sb.row.red}` : null, text: true },
  ];
  const cell = (v, other, r) => {
    if (v == null) return <span className="dim">—</span>;
    const better = !r.text && other != null && v > other;
    return <span className="mn" style={{ fontWeight: 800, color: better ? "var(--green)" : undefined }}>{r.fmt ? r.fmt(v) : v}</span>;
  };

  return (
    <div>
      <PageHero
        eyebrow={t("nav2.compare", "Compare")}
        title={`⚖️ ${t("nav2.compare", "Compare")}`}
        subtitle={t("nav2.compareSub", "Players head to head")}
      />
      <div className="wrap">
        {valued.isError && <StatusMessage kind="error" onRetry={() => valued.refetch()} />}
        {valued.isLoading && <StatusMessage kind="loading" />}
        {!valued.isLoading && a && b && (
          <Card>
            <CardHead
              title={`${a.name} · ${b.name}`}
              right={<ShareButton title={`${a.name} · ${b.name} — FAS`} text={t("compare.shareText", { a: a.name, b: b.name, defaultValue: "{{a}} vs {{b}} on FAS" })} />}
            />
            <CardBody>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <PlayerPicker all={all} value={a.key} onPick={pick("a")} label={t("compare.playerA", "Player 1")} />
                <PlayerPicker all={all} value={b.key} onPick={pick("b")} label={t("compare.playerB", "Player 2")} />
                <PlayerColumn player={a} />
                <PlayerColumn player={b} />
              </div>
              <table style={{ marginTop: 16 }}>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.k}>
                      <td className="c" style={{ width: "30%" }}>{cell(r.a, r.b, r)}</td>
                      <td className="c" style={{ color: "var(--text3)", fontSize: "var(--fs-sm)", textTransform: "uppercase", letterSpacing: ".5px" }}>{r.k}</td>
                      <td className="c" style={{ width: "30%" }}>{cell(r.b, r.a, r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(sa.isLoading || sb.isLoading) && <StatusMessage kind="loading" />}
              {(!a.clubIso || !b.clubIso) && <div className="dash-empty" style={{ marginTop: 8 }}>{t("compare.abroadNote", "Players at clubs outside Africa have no season statistics on FAS yet.")}</div>}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ComparePage;
