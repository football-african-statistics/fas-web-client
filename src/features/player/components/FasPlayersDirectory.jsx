import { useState } from "react";
import { useTranslation } from "react-i18next";
import PlayerTile from "../../country/components/PlayerTile";
import { formatEuros } from "../../country/data/clubProfile";
import { nationalityName } from "../../../lib/nationality";
import { playerPhotoByName } from "../data/playerPhotos";
import { hostFlagUrl } from "../../abroad/data/hosts";
import { FlagImg } from "../../abroad/components/AbroadParts";
import ClubCrest from "../../country/components/ClubCrest";
import { useValuedPlayers } from "../../marketValue/data/marketValue";

const PAGE = 48;
const POSITIONS = ["GK", "DF", "MF", "FW"];
const SHIRT = { men: "#2b6cd4", women: "#c2185b" };
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Directorio de jugadores con los datos de FAS (plantillas de las ligas
 * africanas y convocados que juegan fuera), mientras la API no tenga
 * jugadores: búsqueda por nombre o club, filtros por sexo, dónde juegan,
 * selección y posición, y mosaico enlazado a la ficha de cada jugador.
 */
const FasPlayersDirectory = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const all = useValuedPlayers().data;
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("men");
  const [scope, setScope] = useState("");
  const [nation, setNation] = useState("");
  const [pos, setPos] = useState("");
  const [shown, setShown] = useState(PAGE);
  if (!all) return <div className="dash-empty">{t("comp.loading", "Loading…")}</div>;

  const reset = (setter) => (v) => { setter(v); setShown(PAGE); };
  const term = norm(q.trim());
  const ofGender = all.filter((p) => p.gender === gender);
  const nations = [...new Set(ofGender.map((p) => p.nation).filter(Boolean))].sort((a, b) => nationalityName(a, lang).localeCompare(nationalityName(b, lang)));
  const list = ofGender.filter((p) => (!term || norm(p.name).includes(term) || norm(p.club).includes(term))
    && (!scope || (scope === "abroad") === p.abroad) && (!nation || p.nation === nation) && (!pos || p.pos === pos));

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
        <input type="search" className="dash-input" style={{ maxWidth: 260 }} aria-label={t("pages.playersList.search", "Search by name…")} placeholder={t("fasPlayers.search", "Name or club…")} value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        <div role="group" aria-label={t("fasPlayers.gender", "Gender")} style={{ display: "flex", gap: 4 }}>
          {["men", "women"].map((g) => (
            <button key={g} type="button" aria-pressed={gender === g} onClick={() => { reset(setGender)(g); setNation(""); }} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>{t(`nationalTeams.gender.${g}`)}</button>
          ))}
        </div>
        <div role="group" aria-label={t("mv.scope", "Where they play")} style={{ display: "flex", gap: 4 }}>
          {["", "africa", "abroad"].map((s) => (
            <button key={s || "all"} type="button" aria-pressed={scope === s} onClick={() => reset(setScope)(s)} className={`dash-btn ${scope === s ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>{t(`mv.scopes.${s || "all"}`)}</button>
          ))}
        </div>
        <select className="dash-input" style={{ maxWidth: 200 }} aria-label={t("abroadHub.nation", "National team")} value={nation} onChange={(e) => reset(setNation)(e.target.value)}>
          <option value="">{t("fasPlayers.allNationalities", "All nationalities")}</option>
          {nations.map((iso) => <option key={iso} value={iso}>{nationalityName(iso, lang)}</option>)}
        </select>
        <select className="dash-input" style={{ maxWidth: 170 }} aria-label={t("abroadHub.position", "Position")} value={pos} onChange={(e) => reset(setPos)(e.target.value)}>
          <option value="">{t("pages.playersList.allPositions", "All positions")}</option>
          {POSITIONS.map((x) => <option key={x} value={x}>{t(`pages.countryClub.pos.${x}`)}</option>)}
        </select>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text2)" }}>{t("abroadHub.nPlayers", { count: list.length, defaultValue: "{{count}} players" })}</span>
      </div>
      <div className="player-grid">
        {list.slice(0, shown).map((p) => (
          <PlayerTile
            key={p.key}
            to={p.path}
            p={{ name: p.name, pos: p.pos, no: null, nat: p.nat }}
            photo={playerPhotoByName(p.name)?.url ?? null}
            shirt={SHIRT[gender]}
            meta={<><span>{p.nation ? nationalityName(p.nation, lang) : p.nat ?? "—"}</span><span className="gold" style={{ fontWeight: 700 }}>{formatEuros(p.value)}</span></>}
            sub={(
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                {p.host ? <FlagImg src={hostFlagUrl(p.host.iso)} w={14} /> : p.clubIso ? <ClubCrest iso={p.clubIso} name={p.club} size={14} /> : null}
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.club ?? "—"}</span>
              </span>
            )}
          />
        ))}
      </div>
      {list.length > shown && (
        <div style={{ textAlign: "center", marginTop: 14 }}>
          <button type="button" className="dash-btn dash-btn-o" onClick={() => setShown((n) => n + PAGE)}>{t("abroadHub.more", "Show more")} ({list.length - shown})</button>
        </div>
      )}
      {list.length === 0 && <div className="dash-empty">{t("abroadHub.none", "No players match these filters.")}</div>}
    </>
  );
};

export default FasPlayersDirectory;
