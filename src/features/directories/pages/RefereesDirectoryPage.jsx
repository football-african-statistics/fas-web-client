import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import ContactButton from "../../messaging/components/ContactButton";
import FollowButton from "../../favorites/components/FollowButton";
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

/**
 * Directorio público de árbitros. Consume la API real (`useReferees`) con
 * fallback a `dataSlice.staff` (mock) cuando la API no devuelve filas o falla,
 * siguiendo el patrón de `useAfricaCountries`. Las filas se normalizan a un
 * shape común { id, name, nationality, org, games, country }. Cada nombre
 * enlaza a la ficha del árbitro (`/referees/:id`). Debajo, la lista FIFA de
 * árbitros internacionales de cada federación (FifaRefereesList), con filtros
 * por sexo y función.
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
        games: r.refereeDivision != null ? `D${r.refereeDivision}` : "—",
        country: federationName(r.federationId) ?? r.nationality ?? "—",
        countryId: null,
      }))
    : mockReferees.map((r) => ({
        id: r.id,
        name: r.name,
        nationality: r.nationality,
        org: r.org,
        games: r.games,
        country: countryName(r.countryId),
        countryId: r.countryId,
      }));
  const rows = allRows.filter((r) => ofCountry(r.nationality, r.countryId));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("directories.referees", "Referees")}
        title="🟨 Referees Directory"
        subtitle={t("directories.refereesSub", "Licensed referees across African competitions. Contact details for members.")}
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
              <tr><th>Name</th><th>Nationality</th><th>Category</th><th className="c">Division</th><th>Federation</th><th className="r">Contact</th></tr>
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
                      <FollowButton kind="referee" refId={r.id} label={r.name} />
                      <ContactButton toEmail={emailFor(r.name)} toName={r.name} subject={`Referee enquiry: ${r.name}`} variant="o" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        )}
        {/* Lista FIFA oficial de cada federación (árbitros, asistentes, VAR, futsal y playa). */}
        <FifaRefereesList iso={iso} onPickCountry={setIso} />
      </div>
    </div>
  );
};

export default RefereesDirectoryPage;
