import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { AFRICA_COUNTRIES, AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { COUNTRY_LEAGUES, clubSlug } from "../../country/data/countryLeagues";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { useCountrySquads } from "../../country/hooks/useCountrySquads";
import ClubCrest from "../../country/components/ClubCrest";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { apiLeaguesOf } from "../../apiData/data/apiRegistry";
import { CountryPicker, CountryGrid, PendingCountry, Flag } from "../../country/components/CountryBrowse";
import Icon from "../../../components/atoms/Icon";

const clubCounts = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [
  c.iso,
  (COUNTRY_LEAGUES[c.iso]?.leagues ?? []).reduce((n, l) => n + l.teams.length, 0),
]));

/**
 * Clubes de cada país agrupados por liga (data/countryLeagues.js), con ciudad,
 * entrenador y nº de jugadores cuando se conocen (data/squads). Cada club abre
 * su ficha (`/country/:slug/club/:club`). Filtro por país (`?country=`); sin
 * país, cuadrícula de los 54 países con su número de clubes.
 */
const ClubsByCountry = () => {
  const { t } = useTranslation();
  const [iso, setIso] = useCountryFilter();
  const country = iso ? AFRICA_COUNTRIES[iso] : null;
  const squads = useCountrySquads(iso).data;
  // Ligas estáticas del país y, detrás, las de la API (sin las copas, que repiten clubes).
  useApiCountry(iso);
  const leagues = (iso ? [...(COUNTRY_LEAGUES[iso]?.leagues ?? []), ...apiLeaguesOf(iso).filter((l) => !l.cup)] : []).filter((l) => l.teams.length);

  return (
    <Card style={{ marginTop: 18 }}>
      <CardHead
        title={country
          ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Flag iso={iso} /> {t("browse.clubsOf", { country: country.name, defaultValue: "Clubs · {{country}}" })}</span>
          : `🌍 ${t("browse.clubsByCountry", "Clubs by country")}`}
      />
      <CardBody>
        <div style={{ marginBottom: 12 }}>
          <CountryPicker value={iso} onChange={setIso} counts={clubCounts} allLabel={t("browse.pickCountry", "Choose a country")} />
        </div>
        {!iso && <CountryGrid counts={clubCounts} unit={t("browse.clubsUnit", "clubs")} onPick={setIso} />}
        {iso && leagues.length === 0 && <PendingCountry iso={iso} what={t("browse.clubsWhat", "clubs")} />}
        {leagues.map((l) => (
          <div key={l.id} style={{ marginBottom: 14 }}>
            <div className="squad-pos-lbl" style={{ display: "flex", justifyContent: "space-between" }}>
              <Link to={`/country/${country.slug}/league/${l.id}`} style={{ color: "inherit" }}>{l.name}</Link>
              <span>{l.season ?? ""}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 8, marginTop: 6 }}>
              {l.teams.map(([name, city]) => {
                const info = squads?.[name];
                return (
                  <Link
                    key={name}
                    to={`/country/${country.slug}/club/${clubSlug(name)}`}
                    style={{ display: "block", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--card2)", color: "var(--text)", textDecoration: "none" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 13 }}><ClubCrest iso={iso} name={name} size={22} />{name}</span>
                      {info?.squad?.length > 0 && <span className="mn" style={{ fontSize: "var(--fs-xs)" }}><Icon name="👥" size={12} /> {info.squad.length}</span>}
                    </div>
                    <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{city ?? "—"}</div>
                    {info?.coach && <div style={{ fontSize: "var(--fs-sm)", color: "var(--gold)", marginTop: 2 }}>{info.coach}</div>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
};

export default ClubsByCountry;
