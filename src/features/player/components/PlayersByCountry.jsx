import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { COUNTRY_LEAGUES, clubSlug } from "../../country/data/countryLeagues";
import squadsSummary from "../../country/data/squadsSummary.json";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import ClubCrest from "../../country/components/ClubCrest";
import { playerPath } from "../data/playerProfile";
import { CountryPicker, CountryGrid, PendingCountry, Flag } from "../../country/components/CountryBrowse";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useUrlParams } from "../../../lib/useUrlParams";

const playerCounts = Object.fromEntries(Object.entries(squadsSummary).map(([iso, s]) => [iso, s.players]));
const POSITIONS = ["GK", "DF", "MF", "FW"];
/** Filtros en la URL (`?q=&club=&pos=`), junto a `?country=`: se conservan al volver de una ficha. */
const FILTERS = { q: "", club: "", pos: "" };

/**
 * Jugadores de las plantillas actuales de los clubes de cada país (Wikipedia,
 * data/squads) mientras la API no tenga los jugadores de todas las ligas.
 * Filtro por país (`?country=`), nombre, club y posición; cada club enlaza a su
 * ficha. Sin país elegido, cuadrícula de los 54 países con su nº de jugadores.
 */
const PlayersByCountry = () => {
  const { t } = useTranslation();
  const [iso] = useCountryFilter();
  const [{ q, club, pos }, update] = useUrlParams(FILTERS);
  const country = iso ? AFRICA_COUNTRIES[iso] : null;
  const squads = useCountrySquads(iso);

  const clubs = iso
    ? (COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([name]) => name)).filter((name) => squads.data?.[name]?.squad?.length)
    : [];
  const term = q.trim().toLowerCase();
  const rows = clubs
    .filter((name) => !club || name === club)
    .flatMap((name) => squads.data[name].squad.map((row) => ({ ...toPlayer(row), club: name })))
    .filter((p) => (!pos || p.pos === pos) && (!term || p.name.toLowerCase().includes(term)));

  // País y filtros en un solo cambio de URL (dos cambios seguidos se pisarían).
  const pick = (next) => update({ country: next || "", q: "", club: "", pos: "" });

  return (
    <Card style={{ marginTop: 18, overflowX: "auto" }}>
      <CardHead
        title={country
          ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Flag iso={iso} /> {t("browse.playersOf", { country: country.name, defaultValue: "Players · {{country}}" })}</span>
          : `🌍 ${t("browse.playersByCountry", "Players by country")}`}
      />
      <CardBody>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <CountryPicker value={iso} onChange={pick} counts={playerCounts} allLabel={t("browse.pickCountry", "Choose a country")} />
          {iso && clubs.length > 0 && (
            <>
              <input className="dash-input" style={{ maxWidth: 220 }} aria-label="Search players by country" placeholder={t("pages.playersList.search", "Search by name…")} value={q} onChange={(e) => update({ q: e.target.value })} />
              <select className="dash-select" style={{ maxWidth: 220 }} aria-label="Club" value={club} onChange={(e) => update({ club: e.target.value })}>
                <option value="">{t("pages.playersList.allClubs", "All clubs")}</option>
                {clubs.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
              <select className="dash-select" style={{ maxWidth: 160 }} aria-label="Position" value={pos} onChange={(e) => update({ pos: e.target.value })}>
                <option value="">{t("pages.playersList.allPositions", "All positions")}</option>
                {POSITIONS.map((p) => <option key={p} value={p}>{t(`pages.countryClub.pos.${p}`)}</option>)}
              </select>
            </>
          )}
        </div>

        {!iso && <CountryGrid counts={playerCounts} unit={t("browse.playersUnit", "players")} onPick={pick} />}
        {iso && squads.isLoading && <StatusMessage kind="loading" />}
        {iso && !squads.isLoading && clubs.length === 0 && <PendingCountry iso={iso} what={t("browse.playersWhat", "club squads")} />}
        {iso && clubs.length > 0 && (
          <>
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", marginBottom: 8 }}>
              {t("browse.playersCount", { count: rows.length, clubs: club ? 1 : clubs.length, defaultValue: "{{count}} players · {{clubs}} clubs with a published squad" })}
            </div>
            <table>
              <thead><tr><th>#</th><th>{t("browse.name", "Name")}</th><th className="c">{t("browse.position", "Pos")}</th><th>{t("browse.nationality", "Nationality")}</th><th>{t("browse.club", "Club")}</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={`${p.club}-${p.name}`}>
                    <td className="mn">{p.no ?? "—"}</td>
                    <td style={{ fontWeight: 700 }}><Link to={playerPath(country.slug, p.club, p.name)} style={{ color: "var(--text)" }}>{p.name}</Link>{p.role === "captain" ? " (C)" : ""}</td>
                    <td className="c"><span className="pr-pos">{p.pos ?? "—"}</span></td>
                    <td className="mn">{p.nat ?? "—"}</td>
                    <td><Link to={`/country/${country.slug}/club/${clubSlug(p.club)}`} style={{ color: "var(--blue)", display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={p.club} size={18} />{p.club}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="dash-empty">{t("pages.playersList.noResults", "No players match these filters.")}</div>}
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default PlayersByCountry;
