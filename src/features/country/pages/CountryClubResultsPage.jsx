import { useParams } from "react-router-dom";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { findClub, clubSlug } from "../data/countryLeagues";
import { useClubMatches } from "../hooks/useClubMatches";
import { MatchesByDay } from "../components/LeagueLists";
import StatusMessage from "../../../components/molecules/StatusMessage";
import ClubCrest from "../components/ClubCrest";

/** Todos los resultados de un club (`/country/:slug/club/:club/results`), cada uno con su resumen. */
const CountryClubResultsPage = () => {
  const { slug, club: clubParam } = useParams();
  const { t } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const iso = country?.iso ?? null;
  const apiCountry = useApiCountry(iso);
  const club = iso ? findClub(iso, clubParam) : null;
  const { matches, season, isLoading } = useClubMatches(iso, club);
  const base = club ? `/country/${slug}/club/${clubSlug(club.name)}` : `/country/${slug}`;
  if (!club && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (!club) return <div className="wrap"><StatusMessage kind="notFound" title={t("pages.countryClub.notFound", "Club not found.")} /></div>;

  const won = matches.filter((m) => (m.home.club === club.name ? m.home.score > m.away.score : m.away.score > m.home.score)).length;
  const drawn = matches.filter((m) => m.home.score === m.away.score).length;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={club.name} size={18} />{club.name}</span>}
        title={t("pages.countryClub.results", "Results")}
        subtitle={[club.league.name, season && t("pages.country.seasonLabel", { season, defaultValue: "Season {{season}}" })].filter(Boolean).join(" · ")}
      />
      <div className="wrap">
        <Card>
          <CardHead
            title={t("pages.countryClub.results", "Results")}
            right={matches.length ? <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{t("pages.countryClub.record", { w: won, d: drawn, l: matches.length - won - drawn, defaultValue: "{{w}}W {{d}}D {{l}}L" })}</span> : null}
          />
          <CardBody>
            {isLoading ? <StatusMessage kind="loading" />
              : matches.length === 0 ? <div className="dash-empty">{t("leagueActivity.noResults", "Pending: no public source publishes this league's results yet.")}</div>
                : <MatchesByDay matches={matches} iso={iso} countrySlug={slug} summaryTo={(m) => `${base}/match/${m.id}`} />}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default CountryClubResultsPage;
