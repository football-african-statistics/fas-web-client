import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import PersonHeader from "../../../components/molecules/PersonHeader";
import TabBar from "../../../components/molecules/TabBar";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import ClubCrest from "../../country/components/ClubCrest";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import { clubCrestSrc } from "../../country/data/clubBadge";
import { formatEuros } from "../../country/data/clubProfile";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";
import { nationalityName } from "../../../lib/nationality";
import { BarRow } from "../../abroad/components/AbroadParts";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useTransfers, latestYear } from "../data/transfers";

const PAGE = 50;
const TYPES = ["transfer", "loan", "free"];

/** Club de la operación: escudo y enlace si es de nuestras ligas; si no, solo el nombre. */
const ClubCell = ({ name, club }) => (club
  ? <Link to={club.path} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "inherit", minWidth: 0 }}><ClubCrest iso={club.iso} name={club.name} size={18} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span></Link>
  : <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text2)", minWidth: 0 }}><ClubCrest name={name ?? "—"} size={18} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name ?? "—"}</span></span>);
ClubCell.propTypes = { name: PropTypes.string, club: PropTypes.object };

/** Fila de un traspaso: año, jugador, de → a, tipo e importe. */
const TransferRow = ({ r }) => {
  const { t } = useTranslation();
  return (
    <tr>
      <td className="c mn">{r.year ?? "—"}</td>
      <td style={{ fontWeight: 700 }}><Link to={r.player.path} style={{ color: "inherit" }}>{r.player.name}</Link>{r.player.pos && <span style={{ color: "var(--text3)", fontWeight: 600 }}> · {r.player.pos}</span>}</td>
      <td style={{ maxWidth: 200 }}><ClubCell name={r.from} club={r.fromClub} /></td>
      <td className="c" aria-hidden="true">→</td>
      <td style={{ maxWidth: 200 }}><ClubCell name={r.to} club={r.toClub} /></td>
      <td><span className={`badge ${r.type === "transfer" ? "bg" : "bdim"}`}>{t(`tr.types.${r.type}`)}</span></td>
      <td className="mn" style={{ textAlign: "right", fontWeight: 900, color: r.fee ? "var(--gold)" : "var(--text2)" }}>{r.fee ? formatEuros(r.fee) : t(`tr.types.${r.type}`)}</td>
    </tr>
  );
};
TransferRow.propTypes = { r: PropTypes.object.isRequired };

const TransferTable = ({ rows }) => {
  const { t } = useTranslation();
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead><tr><th className="c">{t("tr.year", "Year")}</th><th>{t("tr.player", "Player")}</th><th>{t("tr.from", "From")}</th><th /><th>{t("tr.to", "To")}</th><th>{t("tr.type", "Type")}</th><th style={{ textAlign: "right" }}>{t("tr.fee", "Fee")}</th></tr></thead>
        <tbody>{rows.map((r) => <TransferRow key={r.id} r={r} />)}</tbody>
      </table>
    </div>
  );
};
TransferTable.propTypes = { rows: PropTypes.array.isRequired };

/**
 * Centro de traspasos (`/transfers`): todos los traspasos de los jugadores de
 * las ligas africanas (los mismos de las fichas de jugador y de club), con
 * cabecera de la última temporada y pestañas (`?tab=`): Resumen, Todos (con
 * filtros `?country=`, `?type=`, `?year=`), Clubes y Países.
 */
const TransfersPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  // "Ver más" en la URL (`?n=`): al volver de una ficha se ve la misma parte de la lista.
  const shown = Math.max(PAGE, Number(params.get("n")) || PAGE);
  const showMore = () => { const p = new URLSearchParams(params); p.set("n", String(shown + PAGE)); setParams(p, { replace: true }); };
  const transfers = useTransfers();
  const all = transfers.data;
  const year = all ? latestYear(all) : null;
  const season = (all ?? []).filter((r) => r.year === year);
  const paid = season.filter((r) => r.fee > 0);
  const spend = paid.reduce((s, r) => s + r.fee, 0);
  const biggest = [...paid].sort((a, b) => b.fee - a.fee);
  const sum = (key) => {
    const m = new Map();
    for (const r of paid) { const k = key(r); if (k) m.set(k, (m.get(k) ?? 0) + r.fee); }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byCountry = sum((r) => r.iso);
  const byClub = sum((r) => (r.toClub ? `${r.toClub.iso}|${r.toClub.name}|${r.toClub.path}` : null));
  const byType = TYPES.map((ty) => [ty, season.filter((r) => r.type === ty).length]);

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v == null || v === "") p.delete(k); else p.set(k, v);
    p.delete("n");
    setParams(p, { replace: true });
  };
  const TABS = [
    { id: "overview", label: t("tr.tabs.overview", "Overview"), icon: "🏠" },
    { id: "all", label: t("tr.tabs.all", "All transfers"), icon: "🔁" },
    { id: "clubs", label: t("tr.tabs.clubs", "Clubs"), icon: "🏟" },
    { id: "countries", label: t("tr.tabs.countries", "Countries"), icon: "🌍" },
  ];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview";
  const fCountry = params.get("country"), fType = params.get("type"), fYear = params.get("year");
  const years = [...new Set((all ?? []).map((r) => r.year).filter(Boolean))].sort((a, b) => b - a).slice(0, 12);
  const filtered = (all ?? []).filter((r) => (!fCountry || r.iso === fCountry) && (!fType || r.type === fType) && (!fYear || String(r.year) === fYear));
  const top = biggest[0];

  return (
    <div>
      <PersonHeader
        photo={<span style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}><EntityLogo src={null} name="CAF" size={72} /></span>}
        name={t("tr.title", "Transfer centre")}
        lines={[t("tr.sub", "Moves of the players in the African leagues"), year ? t("tr.season", { year, defaultValue: "Season {{year}}" }) : null]}
        stats={[
          { label: t("tr.moves", "Transfers"), value: season.length || "—", color: "var(--green)" },
          { label: t("tr.spend", "Total spend"), value: formatEuros(spend), color: "var(--gold)" },
          { label: t("tr.paid", "Paid transfers"), value: paid.length },
          { label: t("tr.types.loan", "Loan"), value: byType[1][1] },
          { label: t("tr.types.free", "Free"), value: byType[2][1] },
          { label: t("tr.average", "Average fee"), value: paid.length ? formatEuros(spend / paid.length) : "—" },
        ]}
        aside={top ? (
          <>
            <div className="ch-lbl">{t("tr.record", "Biggest fee")}</div>
            {top.toClub ? <ClubCrest iso={top.toClub.iso} name={top.toClub.name} size={56} /> : <EntityLogo src={null} name="CAF" size={56} />}
            <Link to={top.player.path} style={{ fontWeight: 900, marginTop: 6, color: "inherit", textAlign: "center" }}>{top.player.name}</Link>
            <div className="ch-split" style={{ textAlign: "center" }}>{top.from} → {top.to}</div>
            <div className="ch-big gold" style={{ fontSize: 20 }}>{formatEuros(top.fee)}</div>
          </>
        ) : null}
      />

      <div className="wrap">
        <TabBar tabs={TABS} active={tab} />
        {transfers.isError ? <StatusMessage kind="error" onRetry={() => transfers.refetch()} /> : !all && <StatusMessage kind="loading" />}

        {all && tab === "overview" && (
          <div className="ov-grid">
            <Card>
              <CardHead title={`🔁 ${t("tr.latest", { year, defaultValue: "Transfers {{year}}" })}`} />
              <TransferTable rows={season.slice(0, 25)} />
              <div style={{ padding: 10, textAlign: "center" }}><Link to={`?tab=all&year=${year}`} style={{ color: "var(--blue)", fontSize: 12 }}>{t("tr.seeAll", "See all transfers")} →</Link></div>
            </Card>
            <div style={{ display: "grid", gap: 14 }}>
              <Card>
                <CardHead title={`💰 ${t("tr.biggest", "Biggest fees")}`} />
                <CardBody>
                  {biggest.slice(0, 6).map((r, i) => (
                    <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: i < 5 ? "1px solid var(--border)" : "none" }}>
                      <span className="mn" style={{ width: 14, color: "var(--text3)" }}>{i + 1}</span>
                      {r.toClub ? <ClubCrest iso={r.toClub.iso} name={r.toClub.name} size={20} /> : <ClubCrest name={r.to} size={20} />}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <Link to={r.player.path} style={{ fontWeight: 700, fontSize: 12, color: "inherit" }}>{r.player.name}</Link>
                        <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.from} → {r.to}</div>
                      </span>
                      <span className="mn gold" style={{ fontWeight: 900 }}>{formatEuros(r.fee)}</span>
                    </div>
                  ))}
                </CardBody>
              </Card>
              <Card>
                <CardHead title={`🌍 ${t("tr.byCountry", "Spend by league")}`} />
                <CardBody>
                  {byCountry.slice(0, 8).map(([iso, v]) => (
                    <Link key={iso} to={`?tab=all&country=${iso}&year=${year}`} style={{ color: "inherit", display: "block" }}>
                      <BarRow label={<><NationalCrest iso={iso} size={16} />{nationalityName(iso, lang)}</>} n={Math.round(v / 1e5) / 10} max={Math.round(byCountry[0][1] / 1e5) / 10} />
                    </Link>
                  ))}
                  <div className="ch-split" style={{ textAlign: "right" }}>{t("mv.millions", "€ millions")}</div>
                </CardBody>
              </Card>
              <Card>
                <CardHead title={`📋 ${t("tr.byType", "By type")}`} />
                <CardBody>{byType.map(([ty, n]) => <BarRow key={ty} label={t(`tr.types.${ty}`)} n={n} max={season.length} />)}</CardBody>
              </Card>
            </div>
          </div>
        )}

        {all && tab === "all" && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
              <select aria-label={t("tr.league", "League")} value={fCountry ?? ""} onChange={(e) => set("country", e.target.value)} className="dash-input" style={{ maxWidth: 220 }}>
                <option value="">{t("tr.allLeagues", "All leagues")}</option>
                {Object.keys(AFRICA_COUNTRIES).filter((iso) => all.some((r) => r.iso === iso)).sort((a, b) => nationalityName(a, lang).localeCompare(nationalityName(b, lang))).map((iso) => <option key={iso} value={iso}>{nationalityName(iso, lang)}</option>)}
              </select>
              <select aria-label={t("tr.year", "Year")} value={fYear ?? ""} onChange={(e) => set("year", e.target.value)} className="dash-input" style={{ maxWidth: 140 }}>
                <option value="">{t("tr.allYears", "All years")}</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <div role="group" aria-label={t("tr.type", "Type")} style={{ display: "flex", gap: 4 }}>
                {[null, ...TYPES].map((ty) => (
                  <button key={ty ?? "all"} type="button" aria-pressed={fType === ty} onClick={() => set("type", ty)} className={`dash-btn ${fType === ty ? "dash-btn-g" : "dash-btn-o"}`} style={{ fontSize: "var(--fs-sm)" }}>
                    {ty ? t(`tr.types.${ty}`) : t("abroadHub.allPositions", "All")}
                  </button>
                ))}
              </div>
              <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text2)" }}>{t("tr.nTransfers", { count: filtered.length, defaultValue: "{{count}} transfers" })}</span>
            </div>
            <Card><TransferTable rows={filtered.slice(0, shown)} /></Card>
            {filtered.length > shown && (
              <div style={{ textAlign: "center", marginTop: 14 }}>
                <button type="button" className="dash-btn dash-btn-o" onClick={showMore}>{t("abroadHub.more", "Show more")} ({filtered.length - shown})</button>
              </div>
            )}
          </>
        )}

        {all && tab === "clubs" && (
          <CrestGrid>
            {byClub.slice(0, 60).map(([key, v]) => {
              const [iso, name, path] = key.split("|");
              return <CrestTile key={key} to={`${path}?tab=transfers`} src={clubCrestSrc(iso, name)} name={name} caption={formatEuros(v)} title={`${name} · ${t("tr.spend", "Total spend")} ${year}: ${formatEuros(v)}`} />;
            })}
          </CrestGrid>
        )}

        {all && tab === "countries" && (
          <CrestGrid>
            {byCountry.map(([iso, v]) => (
              <CrestTile
                key={iso}
                to={`?tab=all&country=${iso}&year=${year}`}
                src={nationalCrestOf(iso, "men") ? nationalCrestUrl(iso, "men") : nationalBadgeUrl(iso)}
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

export default TransfersPage;
