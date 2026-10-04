import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import ContactButton from "../../messaging/components/ContactButton";
import FollowButton from "../../favorites/components/FollowButton";
import { selectReferees, selectCountries } from "../../../app/slices/dataSlice";
import { useReferees } from "../../officials/hooks/useOfficials";
import { useFederations } from "../../governance/hooks/useGovernance";
import { fullName } from "../../../lib/entityFormat";
import { refereeEmailFor as emailFor } from "../utils/refereeEmail";

/**
 * Directorio público de árbitros. Consume la API real (`useReferees`) con
 * fallback a `dataSlice.staff` (mock) cuando la API no devuelve filas o falla,
 * siguiendo el patrón de `useAfricaCountries`. Las filas se normalizan a un
 * shape común { id, name, nationality, org, games, country }. Cada nombre
 * enlaza a la ficha del árbitro (`/referees/:id`).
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

  const rows = usingApi
    ? apiRows.map((r) => ({
        id: r.id,
        name: fullName(r),
        nationality: r.nationality,
        org: `${r.badgeType}${r.isFifaBadge ? " · FIFA" : ""}`,
        games: r.refereeDivision != null ? `D${r.refereeDivision}` : "—",
        country: federationName(r.federationId) ?? r.nationality ?? "—",
      }))
    : mockReferees.map((r) => ({
        id: r.id,
        name: r.name,
        nationality: r.nationality,
        org: r.org,
        games: r.games,
        country: countryName(r.countryId),
      }));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("directories.referees", "Referees")}
        title="🟨 Referees Directory"
        subtitle={t("directories.refereesSub", "Licensed referees across African competitions. Contact details for members.")}
      />
      <div className="wrap">
        <Card style={{ overflowX: "auto", maxWidth: 900 }}>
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
          {apiReferees.isLoading && rows.length === 0 && <div className="dash-empty">Loading…</div>}
          {rows.length === 0 && !apiReferees.isLoading && <div className="dash-empty">No referees listed yet.</div>}
        </Card>
      </div>
    </div>
  );
};

export default RefereesDirectoryPage;
