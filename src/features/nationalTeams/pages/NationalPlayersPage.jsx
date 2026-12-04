import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { nationalityName } from "../../../lib/nationality";
import { useNationalPlayers, countBy } from "../../abroad/data/abroad";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { NationalPlayerTile } from "../../abroad/components/AbroadParts";

const POSITIONS = ["GK", "DF", "MF", "FW"];
const PAGE = 48;

/**
 * Jugadores internacionales (`/international-players`): todos los convocados
 * de las 54 selecciones (nationalSquads.json), jueguen en África o fuera. Filtros
 * en la URL: `gender`, `nation`, `where` (africa | abroad), `pos` y `q`. Cada
 * jugador abre su ficha de selección.
 */
const NationalPlayersPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  // "Ver más" en la URL (`?n=`): al volver de una ficha se ve la misma parte de la lista.
  const shown = Math.max(PAGE, Number(params.get("n")) || PAGE);
  const showMore = () => { const p = new URLSearchParams(params); p.set("n", String(shown + PAGE)); setParams(p, { replace: true }); };
  const national = useNationalPlayers();
  const all = national.data;
  const gender = params.get("gender") === "women" ? "women" : "men";
  const fNation = params.get("nation"), fWhere = params.get("where"), fPos = params.get("pos"), q = params.get("q") ?? "";
  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    p.delete("n");
    setParams(p, { replace: true });
  };

  const ofGender = (all ?? []).filter((p) => p.gender === gender);
  const nations = countBy(ofGender, (p) => p.nation).sort((a, b) => nationalityName(a[0], lang).localeCompare(nationalityName(b[0], lang)));
  const needle = q.trim().toLowerCase();
  const list = ofGender
    .filter((p) => (!fNation || p.nation === fNation)
      && (!fWhere || (fWhere === "abroad" ? Boolean(p.host) : !p.host))
      && (!fPos || p.pos === fPos)
      && (!needle || p.name.toLowerCase().includes(needle)))
    .sort((a, b) => (b.caps ?? 0) - (a.caps ?? 0) || a.name.localeCompare(b.name));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("natPlayers.eyebrow", "National teams")}
        title={`🌍 ${t("natPlayers.title", "International players")}`}
        subtitle={t("natPlayers.sub", "Every player called up by the 54 African national teams, at home or abroad.")}
      />
      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
          <div role="tablist" style={{ display: "flex", gap: 6 }}>
            {["men", "women"].map((g) => (
              <button key={g} type="button" role="tab" aria-selected={gender === g} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => set("gender", g === "women" ? "women" : null)}>
                {t(`nationalTeams.gender.${g}`)}
              </button>
            ))}
          </div>
          <select aria-label={t("abroadHub.nation", "National team")} value={fNation ?? ""} onChange={(e) => set("nation", e.target.value)} className="dash-input" style={{ maxWidth: 220 }}>
            <option value="">{t("abroadHub.allNations", "All national teams")}</option>
            {nations.map(([iso, n]) => <option key={iso} value={iso}>{nationalityName(iso, lang)} ({n})</option>)}
          </select>
          <select aria-label={t("natPlayers.where", "Plays in")} value={fWhere ?? ""} onChange={(e) => set("where", e.target.value)} className="dash-input" style={{ maxWidth: 200 }}>
            <option value="">{t("natPlayers.anywhere", "Africa and abroad")}</option>
            <option value="africa">{t("abroadHub.playsInAfrica", "Plays in Africa")}</option>
            <option value="abroad">{t("abroadHub.playsAbroad", "Plays abroad")}</option>
          </select>
          <div role="group" aria-label={t("abroadHub.position", "Position")} style={{ display: "flex", gap: 4 }}>
            {[null, ...POSITIONS].map((pos) => (
              <button key={pos ?? "all"} type="button" aria-pressed={fPos === pos} onClick={() => set("pos", pos)} className={`dash-btn ${fPos === pos ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>
                {pos ? t(`pages.countryClub.pos.${pos}`) : t("abroadHub.allPositions", "All")}
              </button>
            ))}
          </div>
          <input type="search" value={q} onChange={(e) => set("q", e.target.value)} placeholder={t("natPlayers.search", "Search player")} aria-label={t("natPlayers.search", "Search player")} className="dash-input" style={{ maxWidth: 200 }} />
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text2)" }}>{t("abroadHub.nPlayers", { count: list.length, defaultValue: "{{count}} players" })}</span>
        </div>
        {national.isError ? <StatusMessage kind="error" onRetry={() => national.refetch()} /> : !all && <StatusMessage kind="loading" />}
        {all && (
          <>
            <div className="player-grid">{list.slice(0, shown).map((p) => <NationalPlayerTile key={`${p.nation}-${p.slug}`} p={p} />)}</div>
            {list.length > shown && (
              <div style={{ textAlign: "center", marginTop: 14 }}>
                <button type="button" className="dash-btn dash-btn-o" onClick={showMore}>{t("abroadHub.more", "Show more")} ({list.length - shown})</button>
              </div>
            )}
            {list.length === 0 && <div className="dash-empty">{t("abroadHub.none", "No players match these filters.")}</div>}
          </>
        )}
      </div>
    </div>
  );
};

export default NationalPlayersPage;
