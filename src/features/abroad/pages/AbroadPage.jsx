import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import Icon from "../../../components/atoms/Icon";
import PersonHeader from "../../../components/molecules/PersonHeader";
import TabBar from "../../../components/molecules/TabBar";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";
import { formatEuros } from "../../country/data/clubProfile";
import { nationalityName } from "../../../lib/nationality";
import { REGIONS, hostFlagUrl, hostName } from "../data/hosts";
import { useNationalPlayers, abroadSummary, nationalPlayerPath } from "../data/abroad";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { NationalPlayerTile, FlagImg, BarRow, HostClub } from "../components/AbroadParts";

const PAGE = 48;
const POSITIONS = ["GK", "DF", "MF", "FW"];

/**
 * Jugadores africanos en el extranjero (`/abroad`, `/abroad/:region`): los
 * convocados reales de las 54 selecciones que juegan fuera de África, con
 * cabecera de cifras y pestañas (`?tab=`): Resumen (destinos, regiones,
 * selecciones y los más valiosos), Jugadores (mosaico con filtros `?nation=`,
 * `?country=`, `?pos=`), Selecciones y Clubes. `?gender=women` para las
 * jugadoras. Cada jugador abre su ficha y cada selección la suya.
 */
const AbroadPage = () => {
  const { region: regionParam } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  // "Ver más" en la URL (`?n=`): al volver de una ficha se ve la misma parte de la lista.
  const shown = Math.max(PAGE, Number(params.get("n")) || PAGE);
  const showMore = () => { const p = new URLSearchParams(params); p.set("n", String(shown + PAGE)); setParams(p, { replace: true }); };
  const national = useNationalPlayers();
  const all = national.data;
  const region = REGIONS.includes(regionParam) ? regionParam : null;
  const gender = params.get("gender") === "women" ? "women" : "men";
  const regionLabel = (r) => t(`abroadHub.regions.${r}`, r);

  if (regionParam === "antarctica") {
    return (
      <div className="wrap" style={{ textAlign: "center", paddingTop: 60 }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}><Icon name="🧊" size={64} /></div>
        <div style={{ fontFamily: "var(--head)", fontSize: 28, fontWeight: 900, marginBottom: 8 }}>{t("p5.ab.antarcticaTitle")}</div>
        <div style={{ fontSize: 13, color: "var(--text2)", maxWidth: 400, margin: "0 auto" }}>{t("p5.ab.antarcticaBody")}</div>
      </div>
    );
  }
  if (regionParam && !region) {
    return <div className="wrap"><StatusMessage kind="notFound" title={t("p5.ab.notFound")} /></div>;
  }

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v == null || v === "") p.delete(k); else p.set(k, v);
    p.delete("n");
    setParams(p, { replace: true });
  };
  const called = (all ?? []).filter((p) => p.gender === gender);
  const abroad = called.filter((p) => p.host && (!region || p.host.region === region));
  const s = abroadSummary(abroad);
  const top = [...abroad].sort((a, b) => b.value - a.value);
  const TABS = [
    { id: "overview", label: t("abroadHub.tabs.overview", "Overview"), icon: "🏠" },
    { id: "players", label: t("abroadHub.tabs.players", "Players"), icon: "👥" },
    { id: "nations", label: t("abroadHub.tabs.nations", "National teams"), icon: "🛡" },
    { id: "clubs", label: t("abroadHub.tabs.clubs", "Clubs"), icon: "🏟" },
  ];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview";
  const toPlayers = (k, v) => {
    const p = new URLSearchParams(params);
    p.set("tab", "players");
    p.set(k, v);
    return `?${p.toString()}`;
  };

  // Filtros de la pestaña Jugadores
  const fNation = params.get("nation"), fCountry = params.get("country"), fPos = params.get("pos");
  const filtered = top.filter((p) => (!fNation || p.nation === fNation) && (!fCountry || p.host.iso === fCountry) && (!fPos || p.pos === fPos));
  const genderSwitch = (
    <div role="tablist" style={{ display: "flex", gap: 4, marginTop: 4 }}>
      {["men", "women"].map((g) => (
        <button key={g} type="button" role="tab" aria-selected={gender === g} onClick={() => { const p = new URLSearchParams(); if (g === "women") p.set("gender", "women"); if (params.get("tab")) p.set("tab", params.get("tab")); setParams(p, { replace: true }); }} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-xs)", padding: "4px 8px" }}>
          {t(`nationalTeams.gender.${g}`)}
        </button>
      ))}
    </div>
  );
  const mainHost = s.hosts[0];
  const qs = gender === "women" ? "?gender=women" : "";

  return (
    <div>
      <PersonHeader
        photo={<span style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}><EntityLogo src={null} name="CAF" size={72} /></span>}
        name={region ? t("abroadHub.titleRegion", { region: regionLabel(region), defaultValue: "Africans in {{region}}" }) : t("abroadHub.title", "Africans abroad")}
        lines={[t("abroadHub.sub", "Players called up by the 54 national teams who play outside Africa")]}
        badges={genderSwitch}
        stats={[
          { label: t("abroadHub.players", "Players"), value: s.players, color: "var(--green)" },
          { label: t("abroadHub.share", "Of all called up"), value: called.length ? `${Math.round((100 * abroad.length) / called.length)}%` : "—", sub: t("abroadHub.ofTotal", { total: called.length, defaultValue: "of {{total}}" }) },
          { label: t("abroadHub.nations", "National teams"), value: s.nations },
          { label: t("abroadHub.countries", "Countries"), value: s.hosts.length },
          { label: t("abroadHub.clubs", "Clubs"), value: s.clubs.length },
          { label: t("abroadHub.value", "Total value"), value: formatEuros(s.value), color: "var(--gold)" },
        ]}
        aside={mainHost ? (
          <>
            <div className="ch-lbl">{t("abroadHub.mainDestination", "Main destination")}</div>
            <FlagImg src={hostFlagUrl(mainHost[0])} w={72} />
            <div style={{ fontWeight: 900, marginTop: 6, textTransform: "uppercase" }}>{hostName(mainHost[0], lang)}</div>
            <div className="ch-split">{t("abroadHub.nPlayers", { count: mainHost[1], defaultValue: "{{count}} players" })}</div>
          </>
        ) : null}
      />

      <div className="wrap">
        <div style={{ marginBottom: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Link to={`/abroad${qs}`} className={`dash-btn ${!region ? "dash-btn-g" : "dash-btn-o"}`} style={{ textDecoration: "none", fontSize: "var(--fs-sm)" }}><Icon name="🌍" size={15} /> {t("abroadHub.all", "All destinations")}</Link>
          {REGIONS.map((r) => (
            <Link key={r} to={`/abroad/${r}${qs}`} className={`dash-btn ${region === r ? "dash-btn-g" : "dash-btn-o"}`} style={{ textDecoration: "none", fontSize: "var(--fs-sm)" }}>
              {regionLabel(r)} <span className="mn" style={{ color: "inherit" }}>({called.filter((p) => p.host?.region === r).length})</span>
            </Link>
          ))}
        </div>
        <TabBar tabs={TABS} active={tab} />
        {national.isError ? <StatusMessage kind="error" onRetry={() => national.refetch()} /> : !all && <StatusMessage kind="loading" />}

        {all && tab === "overview" && (
          <div className="ov-grid">
            <div style={{ minWidth: 0 }}>
              <Card>
                <CardHead title={`✈️ ${t("abroadHub.destinations", "Destinations")}`} />
                <CardBody>
                  <CrestGrid>
                    {s.hosts.map(([iso, n]) => (
                      <CrestTile key={iso} to={toPlayers("country", iso)} src={hostFlagUrl(iso)} name={hostName(iso, lang)} caption={t("abroadHub.nPlayers", { count: n, defaultValue: "{{count}} players" })} />
                    ))}
                  </CrestGrid>
                </CardBody>
              </Card>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              {!region && (
                <Card>
                  <CardHead title={`🌐 ${t("abroadHub.byRegion", "By region")}`} />
                  <CardBody>
                    {s.regions.map(([r, n]) => <Link key={r} to={`/abroad/${r}${qs}`} style={{ color: "inherit", display: "block" }}><BarRow label={regionLabel(r)} n={n} max={s.players} /></Link>)}
                  </CardBody>
                </Card>
              )}
              <Card>
                <CardHead title={`🛡 ${t("abroadHub.topNations", "National teams with most players abroad")}`} />
                <CardBody>
                  {s.byNation.slice(0, 8).map(([iso, n]) => (
                    <Link key={iso} to={toPlayers("nation", iso)} style={{ color: "inherit", display: "block" }}>
                      <BarRow label={<><NationalCrest iso={iso} gender={gender} size={16} />{nationalityName(iso, lang)}</>} n={n} max={s.byNation[0][1]} />
                    </Link>
                  ))}
                </CardBody>
              </Card>
              <Card>
                <CardHead title={`💎 ${t("abroadHub.mostValuable", "Most valuable")}`} />
                <CardBody>
                  {top.slice(0, 5).map((p, i) => (
                    <Link key={`${p.nation}-${p.slug}`} to={nationalPlayerPath(p.nation, p.name, p.gender)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", color: "inherit", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                      <span className="mn" style={{ width: 14, color: "var(--text3)" }}>{i + 1}</span>
                      <NationalCrest iso={p.nation} gender={gender} size={18} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 12 }}>{p.name}</div>
                        <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}><HostClub p={p} /></div>
                      </span>
                      <span className="mn gold" style={{ fontWeight: 900 }}>{formatEuros(p.value)}</span>
                    </Link>
                  ))}
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {all && tab === "players" && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
              <select aria-label={t("abroadHub.nation", "National team")} value={fNation ?? ""} onChange={(e) => set("nation", e.target.value)} className="dash-input" style={{ maxWidth: 220 }}>
                <option value="">{t("abroadHub.allNations", "All national teams")}</option>
                {s.byNation.map(([iso, n]) => <option key={iso} value={iso}>{nationalityName(iso, lang)} ({n})</option>)}
              </select>
              <select aria-label={t("abroadHub.country", "Country")} value={fCountry ?? ""} onChange={(e) => set("country", e.target.value)} className="dash-input" style={{ maxWidth: 220 }}>
                <option value="">{t("abroadHub.allCountries", "All countries")}</option>
                {s.hosts.map(([iso, n]) => <option key={iso} value={iso}>{hostName(iso, lang)} ({n})</option>)}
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
            <div className="player-grid">{filtered.slice(0, shown).map((p) => <NationalPlayerTile key={`${p.nation}-${p.slug}`} p={p} />)}</div>
            {filtered.length > shown && (
              <div style={{ textAlign: "center", marginTop: 14 }}>
                <button type="button" className="dash-btn dash-btn-o" onClick={showMore}>{t("abroadHub.more", "Show more")} ({filtered.length - shown})</button>
              </div>
            )}
            {filtered.length === 0 && <div className="dash-empty">{t("abroadHub.none", "No players match these filters.")}</div>}
          </>
        )}

        {all && tab === "nations" && (
          <CrestGrid>
            {s.byNation.map(([iso, n]) => (
              <CrestTile
                key={iso}
                to={toPlayers("nation", iso)}
                src={nationalCrestOf(iso, gender) ? nationalCrestUrl(iso, gender) : nationalBadgeUrl(iso)}
                name={nationalityName(iso, lang)}
                caption={t("abroadHub.nPlayers", { count: n, defaultValue: "{{count}} players" })}
              />
            ))}
          </CrestGrid>
        )}

        {all && tab === "clubs" && (
          <Card>
            <CardHead title={`🏟 ${t("abroadHub.clubsTitle", "Clubs with the most African internationals")}`} />
            <table>
              <thead><tr><th className="c">#</th><th>{t("abroadHub.club", "Club")}</th><th>{t("abroadHub.country", "Country")}</th><th className="c">{t("abroadHub.players", "Players")}</th><th>{t("abroadHub.nations", "National teams")}</th></tr></thead>
              <tbody>
                {s.clubs.slice(0, 40).map(([key, n], i) => {
                  const [iso, club] = key.split("|");
                  const mates = abroad.filter((p) => p.host.iso === iso && p.club === club);
                  return (
                    <tr key={key}>
                      <td className="c mn">{i + 1}</td>
                      <td style={{ fontWeight: 700 }}>{club}</td>
                      <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FlagImg src={hostFlagUrl(iso)} />{hostName(iso, lang)}</span></td>
                      <td className="c mn" style={{ fontWeight: 900 }}>{n}</td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>
                          {mates.map((p) => (
                            <Link key={`${p.nation}-${p.slug}`} to={nationalPlayerPath(p.nation, p.name, p.gender)} title={`${p.name} · ${nationalityName(p.nation, lang)}`}>
                              <NationalCrest iso={p.nation} gender={gender} size={18} />
                            </Link>
                          ))}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AbroadPage;
