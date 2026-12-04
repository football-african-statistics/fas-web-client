import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import PersonHeader from "../../../components/molecules/PersonHeader";
import TabBar from "../../../components/molecules/TabBar";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import PlayerTile, { Silhouette } from "../../country/components/PlayerTile";
import ClubCrest from "../../country/components/ClubCrest";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";
import { clubCrestSrc } from "../../country/data/clubBadge";
import { clubSlug } from "../../country/data/countryLeagues";
import { formatEuros } from "../../country/data/clubProfile";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { playerPhotoByName } from "../../player/data/playerPhotos";
import { nationalityName } from "../../../lib/nationality";
import { fullName, formatValue } from "../../../lib/entityFormat";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { hostFlagUrl, hostName } from "../../abroad/data/hosts";
import { FlagImg, BarRow } from "../../abroad/components/AbroadParts";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useValuedPlayers, sumBy } from "../data/marketValue";

const PAGE = 48;
const SHIRT = { men: "#2b6cd4", women: "#c2185b" };
const POSITIONS = ["GK", "DF", "MF", "FW"];

/** Club (con escudo si es de una liga africana) o club y país (si juega fuera). */
const ClubLine = ({ p }) => {
  const { i18n } = useTranslation();
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 }}>
      {p.host ? <FlagImg src={hostFlagUrl(p.host.iso)} title={hostName(p.host.iso, i18n.language)} w={14} /> : p.clubIso ? <ClubCrest iso={p.clubIso} name={p.club} size={14} /> : null}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.club ?? "—"}</span>
    </span>
  );
};
ClubLine.propTypes = { p: PropTypes.object.isRequired };

/**
 * Valor de mercado (`/market-value`, `?gender=women`): ranking de todos los
 * jugadores de FAS (plantillas de las ligas africanas y convocados que juegan
 * fuera), con cabecera de cifras y pestañas (`?tab=`): Resumen (top 20 y
 * valor por selección y por liga), Jugadores (mosaico con filtros), Clubes
 * (plantillas más valiosas) y Selecciones. Si la API tiene jugadores con
 * valor, su ranking va primero en el Resumen.
 */
const MarketValuePage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  const shown = Math.max(PAGE, Number(params.get("n")) || PAGE);
  const valued = useValuedPlayers();
  const all = valued.data;
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const apiTeams = useTeams({ page: 1, limit: 500 });
  const gender = params.get("gender") === "women" ? "women" : "men";

  const teamOf = (id) => (apiTeams.data?.items ?? []).find((tm) => tm.id === id);
  const teamName = (id) => teamOf(id)?.name;
  // Ranking de la API solo con los jugadores de la vista elegida (por el sexo de su
  // equipo): antes la vista femenina mostraba jugadores de equipos masculinos.
  const API_GENDER = { men: "MASCULINE", women: "FEMININE" };
  const ranked = (apiPlayers.data?.items ?? [])
    .filter((p) => p.marketValue && teamOf(p.teamId)?.teamGender === API_GENDER[gender])
    .sort((a, b) => b.marketValue - a.marketValue).slice(0, 20);
  const genderLabel = t(`mv.genders.${gender}`);

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v == null || v === "") p.delete(k); else p.set(k, v);
    p.delete("n"); // un filtro nuevo vuelve a la primera página
    setParams(p, { replace: true });
  };
  const list = (all ?? []).filter((p) => p.gender === gender);
  const total = list.reduce((s, p) => s + p.value, 0);
  const byNation = sumBy(list, (p) => p.nation);
  const byLeague = sumBy(list.filter((p) => !p.abroad), (p) => p.clubIso);
  const byClub = sumBy(list.filter((p) => !p.abroad), (p) => `${p.clubIso}|${p.club}`);
  const abroadValue = list.filter((p) => p.abroad).reduce((s, p) => s + p.value, 0);
  const best = list[0];

  const TABS = [
    { id: "overview", label: t("mv.tabs.overview", "Overview"), icon: "🏠" },
    { id: "players", label: t("mv.tabs.players", "Players"), icon: "👥" },
    { id: "clubs", label: t("mv.tabs.clubs", "Clubs"), icon: "🏟" },
    { id: "nations", label: t("mv.tabs.nations", "National teams"), icon: "🛡" },
  ];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview";
  const scope = params.get("scope");
  const fNation = params.get("nation"), fPos = params.get("pos");
  const filtered = list.filter((p) => (!scope || (scope === "abroad") === p.abroad) && (!fNation || p.nation === fNation) && (!fPos || p.pos === fPos));
  const photoOf = (p) => playerPhotoByName(p.name);

  const genderSwitch = (
    <div role="tablist" style={{ display: "flex", gap: 4, marginTop: 4 }}>
      {["men", "women"].map((g) => (
        <button key={g} type="button" role="tab" aria-selected={gender === g} onClick={() => {
          // Se conserva la pestaña; los filtros (selección, posición…) son de la otra vista y se quitan.
          const p = new URLSearchParams();
          if (g === "women") p.set("gender", "women");
          if (params.get("tab")) p.set("tab", params.get("tab"));
          setParams(p, { replace: true });
        }} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-xs)", padding: "4px 8px" }}>
          {t(`mv.genders.${g}`)}
        </button>
      ))}
    </div>
  );

  const row = (p, i) => (
    <Link key={p.key} to={p.path} className="mv-row" style={{ color: "inherit" }}>
      <div className="mv-rank">{i + 1}</div>
      {p.nation ? <NationalCrest iso={p.nation} gender={gender} size={20} /> : <span style={{ width: 20 }} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="mv-name">{p.name}</div>
        <div className="mv-club"><ClubLine p={p} />{p.pos ? ` · ${t(`pages.countryClub.pos.${p.pos}`)}` : ""}</div>
      </div>
      <div className="mv-value">{formatEuros(p.value)}</div>
    </Link>
  );

  return (
    <div>
      <PersonHeader
        photo={<span style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}><EntityLogo src={null} name="CAF" size={72} /></span>}
        name={t("mv.title", "Market value")}
        lines={[gender === "women"
          ? t("mv.subWomen", "Women only: squads of the African women's leagues and African women internationals playing abroad")
          : t("mv.subMen", "Men only: squads of the African men's leagues and African internationals playing abroad")]}
        badges={genderSwitch}
        stats={[
          { label: t("mv.players", "Players valued"), value: list.length || "—" },
          { label: t("mv.total", "Total value"), value: formatEuros(total), color: "var(--gold)" },
          { label: t("mv.average", "Average"), value: list.length ? formatEuros(total / list.length) : "—" },
          { label: t("mv.abroadShare", "Abroad"), value: total ? `${Math.round((100 * abroadValue) / total)}%` : "—", sub: formatEuros(abroadValue) },
          { label: t("mv.topLeague", "Most valuable league"), value: byLeague[0] ? <NationalCrest iso={byLeague[0][0]} size={28} /> : "—", sub: byLeague[0] ? `${nationalityName(byLeague[0][0], lang)} · ${formatEuros(byLeague[0][1])}` : null },
          { label: t("mv.topNation", "Most valuable national pool"), value: byNation[0] ? <NationalCrest iso={byNation[0][0]} gender={gender} size={28} /> : "—", sub: byNation[0] ? `${nationalityName(byNation[0][0], lang)} · ${formatEuros(byNation[0][1])}` : null },
        ]}
        aside={best ? (
          <Link to={best.path} style={{ color: "inherit", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div className="ch-lbl">{t("mv.mostValuable", "Most valuable")}</div>
            <span className="pt-hero-photo">{photoOf(best) ? <img src={photoOf(best).url} alt={best.name} /> : <Silhouette shirt={SHIRT[gender]} />}</span>
            <div style={{ fontWeight: 900, marginTop: 6, textAlign: "center" }}>{best.name}</div>
            <div className="ch-big gold" style={{ fontSize: 20 }}>{formatEuros(best.value)}</div>
          </Link>
        ) : null}
      />

      <div className="wrap">
        <TabBar tabs={TABS} active={tab} />
        {valued.isError ? <StatusMessage kind="error" onRetry={() => valued.refetch()} /> : !all && <StatusMessage kind="loading" />}

        {all && tab === "overview" && (
          <div className="ov-grid">
            <div style={{ minWidth: 0, display: "grid", gap: 14 }}>
              {ranked.length > 0 && (
                <Card>
                  <CardHead title={`${t("mv.fasRanking", "FAS ranking")} · ${genderLabel}`} />
                  <div style={{ padding: "4px 16px" }}>
                    {ranked.map((p, i) => (
                      <Link key={p.id} to={`/player/${p.id}`} className="mv-row" style={{ color: "inherit" }}>
                        <div className="mv-rank">{i + 1}</div>
                        <div style={{ flex: 1 }}><div className="mv-name">{fullName(p)}</div><div className="mv-club">{[teamName(p.teamId) ?? "—", p.position].filter(Boolean).join(" · ")}</div></div>
                        <div className="mv-value">{formatValue(p.marketValue)}</div>
                      </Link>
                    ))}
                  </div>
                </Card>
              )}
              <Card>
                <CardHead title={`💎 ${t("mv.top20", "Top 20")} · ${genderLabel}`} />
                <div style={{ padding: "4px 16px" }}>{list.slice(0, 20).map(row)}</div>
              </Card>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <Card>
                <CardHead title={`🛡 ${t("mv.byNation", "Value by nationality")} · ${genderLabel}`} />
                <CardBody>
                  {byNation.slice(0, 10).map(([iso, v]) => (
                    <Link key={iso} to={`?${new URLSearchParams({ ...(gender === "women" ? { gender } : {}), tab: "players", nation: iso })}`} style={{ color: "inherit", display: "block" }}>
                      <BarRow label={<><NationalCrest iso={iso} gender={gender} size={16} />{nationalityName(iso, lang)}</>} n={Math.round(v / 1e6)} max={Math.round(byNation[0][1] / 1e6)} />
                    </Link>
                  ))}
                  <div className="ch-split" style={{ textAlign: "right" }}>{t("mv.millions", "€ millions")}</div>
                </CardBody>
              </Card>
              <Card>
                <CardHead title={`🏆 ${t("mv.byLeague", "Value by African league")} · ${genderLabel}`} />
                <CardBody>
                  {byLeague.slice(0, 10).map(([iso, v]) => (
                    <Link key={iso} to={`/country/${AFRICA_COUNTRIES[iso]?.slug}`} style={{ color: "inherit", display: "block" }}>
                      <BarRow label={<><NationalCrest iso={iso} size={16} />{nationalityName(iso, lang)}</>} n={Math.round(v / 1e6)} max={Math.round(byLeague[0][1] / 1e6)} />
                    </Link>
                  ))}
                  <div className="ch-split" style={{ textAlign: "right" }}>{t("mv.millions", "€ millions")}</div>
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {all && tab === "players" && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
              <div role="group" aria-label={t("mv.scope", "Where they play")} style={{ display: "flex", gap: 4 }}>
                {[null, "africa", "abroad"].map((s) => (
                  <button key={s ?? "all"} type="button" aria-pressed={scope === s} onClick={() => set("scope", s)} className={`dash-btn ${scope === s ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>
                    {t(`mv.scopes.${s ?? "all"}`)}
                  </button>
                ))}
              </div>
              <select aria-label={t("abroadHub.nation", "National team")} value={fNation ?? ""} onChange={(e) => set("nation", e.target.value)} className="dash-input" style={{ maxWidth: 220 }}>
                <option value="">{t("abroadHub.allNations", "All national teams")}</option>
                {byNation.map(([iso, , n]) => <option key={iso} value={iso}>{nationalityName(iso, lang)} ({n})</option>)}
              </select>
              <div role="group" aria-label={t("abroadHub.position", "Position")} style={{ display: "flex", gap: 4 }}>
                {[null, ...POSITIONS].map((pos) => (
                  <button key={pos ?? "all"} type="button" aria-pressed={fPos === pos} onClick={() => set("pos", pos)} className={`dash-btn ${fPos === pos ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>
                    {pos ? t(`pages.countryClub.pos.${pos}`) : t("abroadHub.allPositions", "All")}
                  </button>
                ))}
              </div>
              <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text2)" }}>{t("abroadHub.nPlayers", { count: filtered.length, defaultValue: "{{count}} players" })}</span>
            </div>
            <div className="player-grid">
              {filtered.slice(0, shown).map((p) => (
                <PlayerTile
                  key={p.key}
                  to={p.path}
                  p={{ name: p.name, pos: p.pos, no: null, nat: p.nat }}
                  photo={photoOf(p)?.url ?? null}
                  shirt={SHIRT[gender]}
                  meta={<><span>{p.nation ? nationalityName(p.nation, lang) : p.nat ?? "—"}</span><span className="gold" style={{ fontWeight: 700 }}>{formatEuros(p.value)}</span></>}
                  sub={<ClubLine p={p} />}
                />
              ))}
            </div>
            {filtered.length > shown && (
              <div style={{ textAlign: "center", marginTop: 14 }}>
                <button type="button" className="dash-btn dash-btn-o" onClick={() => { const p = new URLSearchParams(params); p.set("n", String(shown + PAGE)); setParams(p, { replace: true }); }}>{t("abroadHub.more", "Show more")} ({filtered.length - shown})</button>
              </div>
            )}
          </>
        )}

        {all && tab === "clubs" && (
          <CrestGrid>
            {byClub.slice(0, 60).map(([key, v, n]) => {
              const [iso, club] = key.split("|");
              return <CrestTile key={key} to={`/country/${AFRICA_COUNTRIES[iso]?.slug}/club/${clubSlug(club)}`} src={clubCrestSrc(iso, club)} name={club} caption={formatEuros(v)} title={`${club} · ${n} · ${formatEuros(v)}`} />;
            })}
          </CrestGrid>
        )}

        {all && tab === "nations" && (
          <CrestGrid>
            {byNation.map(([iso, v]) => (
              <CrestTile
                key={iso}
                to={`/national-teams/${iso}${gender === "women" ? "?gender=women" : ""}`}
                src={nationalCrestOf(iso, gender) ? nationalCrestUrl(iso, gender) : nationalBadgeUrl(iso)}
                name={nationalityName(iso, lang)}
                caption={formatEuros(v)}
              />
            ))}
          </CrestGrid>
        )}
      </div>
    </div>
  );
};

export default MarketValuePage;
