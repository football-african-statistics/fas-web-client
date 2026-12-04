import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import ContactButton from "../../messaging/components/ContactButton";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import { selectReferees, selectCountries } from "../../../app/slices/dataSlice";
import { useReferees } from "../../officials/hooks/useOfficials";
import { useFederations } from "../../governance/hooks/useGovernance";
import { fullName } from "../../../lib/entityFormat";
import { refereeEmailFor as emailFor } from "../utils/refereeEmail";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { matchesCountry } from "../../country/data/fifaCodes";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { CountryPicker } from "../../country/components/CountryBrowse";
import FifaRefereesList from "../components/FifaRefereesList";
import { isFifaReferee } from "../data/refereeProfile";

/**
 * Directorio público de árbitros. Consume la API real (`useReferees`) con
 * fallback a `dataSlice.staff` (mock) cuando la API no devuelve filas o falla,
 * siguiendo el patrón de `useAfricaCountries`. Las filas se normalizan a un
 * shape común { id, name, nationality, org, games, country }. Cada nombre
 * enlaza a la ficha del árbitro (`/referees/:id`). Debajo, la lista FIFA de
 * árbitros internacionales de cada federación (FifaRefereesList), con filtros
 * por sexo y función. `?type=fifa` muestra solo los árbitros FIFA (los de la
 * plataforma que están en la lista FIFA, y la lista); `?type=national`, solo los
 * de la plataforma que no lo están.
 */
const RefereesDirectoryPage = () => {
  const { t } = useTranslation();
  const mockReferees = useSelector(selectReferees);
  const countries = useSelector(selectCountries);
  const countryName = (cid) => countries.find((c) => c.id === cid)?.name || "—";

  const apiReferees = useReferees({ page: 1, limit: 100 });
  const federations = useFederations({ page: 1, limit: 300 });
  const federationName = (id) => federations.data?.items?.find((f) => f.id === id)?.name;

  const apiRows = apiReferees.data?.items ?? [];
  const usingApi = apiRows.length > 0;
  const [iso, setIso] = useCountryFilter();
  const [params] = useSearchParams();
  const type = ["fifa", "national"].includes(params.get("type")) ? params.get("type") : null;
  const selected = iso ? AFRICA_COUNTRIES[iso] : null;
  // Árbitro del país elegido: por nacionalidad (código FIFA, ISO o nombre) o por el país del store mock.
  const ofCountry = (nationality, countryId) => !selected
    || matchesCountry(nationality, iso, selected.name)
    || String(countryId ?? "").toUpperCase() === iso;

  const allRows = usingApi
    ? apiRows.map((r) => ({
        id: r.id,
        name: fullName(r),
        nationality: r.nationality,
        org: `${r.badgeType}${r.isFifaBadge ? " · FIFA" : ""}`,
        fifa: Boolean(r.isFifaBadge) || isFifaReferee(fullName(r)),
        games: r.refereeDivision != null ? `D${r.refereeDivision}` : "—",
        country: federationName(r.federationId) ?? r.nationality ?? "—",
        countryId: null,
      }))
    : mockReferees.map((r) => ({
        id: r.id,
        name: r.name,
        nationality: r.nationality,
        org: r.org,
        fifa: isFifaReferee(r.name),
        games: r.games,
        country: countryName(r.countryId),
        countryId: r.countryId,
      }));
  const rows = allRows.filter((r) => ofCountry(r.nationality, r.countryId) && (!type || (type === "fifa") === r.fifa));
  const title = type === "fifa" ? t("referees.fifaTitle", "FIFA referees") : type === "national" ? t("referees.nationalTitle", "Non-FIFA referees") : t("referees.dirTitle", "Referees directory");

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("nav2.referees", "Referees")}
        title={`🟨 ${title}`}
        subtitle={t(`referees.sub.${type ?? "all"}`)}
      />
      <div className="wrap">
        <div style={{ marginBottom: 12 }}>
          <CountryPicker value={iso} onChange={setIso} />
        </div>
        {rows.length > 0 && (
        <Card style={{ overflowX: "auto", marginBottom: 14 }}>
          <CardHead title={t("browse.onPlatform", "On FAS")} />
          <table>
            <thead>
              <tr><th>{t("referees.colName", "Name")}</th><th>{t("referees.colNationality", "Nationality")}</th><th>{t("referees.colCategory", "Category")}</th><th className="c">{t("referees.colDivision", "Division")}</th><th>{t("referees.colFederation", "Federation")}</th><th className="r">{t("referees.colContact", "Contact")}</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 700 }}><Link to={`/referees/${r.id}`} style={{ color: "var(--text)" }}>{r.name}</Link></td>
                  <td>{r.nationality}</td>
                  <td>{r.org}</td>
                  <td className="c"><span className="mn">{r.games}</span></td>
                  <td>{r.country}</td>
                  <td className="r">
                    <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}>
                      <FavoriteStar kind="referee" refId={r.id} to={`/referees/${r.id}`} label={r.name} size={18} />
                      <ContactButton toEmail={emailFor(r.name)} toName={r.name} subject={`Referee enquiry: ${r.name}`} variant="o" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        )}
        {type === "national" && rows.length === 0 && <div className="dash-empty">{t("referees.noNational", "No non-FIFA referees registered yet.")}</div>}
        {/* Lista FIFA oficial de cada federación (árbitros, asistentes, VAR, futsal y playa). */}
        {type !== "national" && <FifaRefereesList iso={iso} onPickCountry={setIso} />}
      </div>
    </div>
  );
};

export default RefereesDirectoryPage;
