import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import PersonHeader from "../../../components/molecules/PersonHeader";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import CompareLink from "../../compare/components/CompareLink";
import TabBar from "../../../components/molecules/TabBar";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { ageFromDob } from "../../../lib/entityFormat";
import { nationalityName } from "../../../lib/nationality";
import { Silhouette } from "../../country/components/PlayerTile";
import ClubCrest from "../../country/components/ClubCrest";
import { formatEuros } from "../../country/data/clubProfile";
import { clubSlug } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { playerPhotoByName } from "../../player/data/playerPhotos";
import IntlParticipation from "../../competitions/components/IntlParticipation";
import { participationOf } from "../../competitions/data/international";
import { useNationalPlayers } from "../../abroad/data/abroad";
import { hostFlagUrl, hostName } from "../../abroad/data/hosts";
import { NationalPlayerTile, FlagImg } from "../../abroad/components/AbroadParts";
import NationalCrest from "../components/NationalCrest";
import { teamOf } from "../data/teams";
import { nationalPlayerProfile } from "../data/nationalPlayerProfile";
import PlayerProfileCard from "../../player/components/PlayerProfileCard";
import { useLeaguePlayers, playerSlug } from "../../player/data/playerProfile";
import { useCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { agentOfPlayer, agentPath } from "../../directories/data/mockAgents";

const SHIRT = { men: "#2b6cd4", women: "#c2185b" };

/**
 * Ficha de un convocado de una selección (`/national-teams/:iso/player/:slug`,
 * `?gender=women`): datos reales de su convocatoria (Wikipedia: nacimiento,
 * partidos y goles internacionales, dorsal, club y país del club) y valor de
 * mercado generado. Pestañas: Resumen, Selección (compañeros de
 * convocatoria), Competiciones de su selección y Su club (otros africanos).
 */
const NationalPlayerPage = () => {
  const { iso: rawIso, slug } = useParams();
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const iso = String(rawIso ?? "").toUpperCase();
  const gender = params.get("gender") === "women" ? "women" : "men";
  const national = useNationalPlayers();
  const all = national.data;
  const country = AFRICA_COUNTRIES[iso] ?? null;
  const p = all?.find((x) => x.nation === iso && x.gender === gender && x.slug === slug) ?? null;
  usePageCrumb(p?.name);
  const africanIso = p?.african?.iso ?? null;
  const leagueReal = useLeaguePlayers(africanIso).data;
  const africanSquads = useCountrySquads(africanIso).data;
  const teamPath = `/national-teams/${iso}${gender === "women" ? "?gender=women" : ""}`;

  if (national.isError) return <div className="wrap"><StatusMessage kind="error" onRetry={() => national.refetch()} /></div>;
  if (!all) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (!p || !country) return <div className="wrap"><StatusMessage kind="notFound" title={t("abroadHub.playerNotFound", "Player not found in the current call-ups.")} /></div>;

  const photo = playerPhotoByName(p.name);
  const age = ageFromDob(p.born);
  const team = teamOf(iso, gender);
  const mates = all.filter((x) => x.nation === iso && x.gender === gender && x.slug !== p.slug);
  const sameClub = p.club ? all.filter((x) => x.club === p.club && x.gender === gender && !(x.nation === iso && x.slug === p.slug)) : [];
  const sameHost = p.host ? all.filter((x) => x.host?.iso === p.host.iso && x.gender === gender && x.nation === iso && x.slug !== p.slug) : [];
  const countrySlugOf = (c) => AFRICA_COUNTRIES[c]?.slug;
  const clubNode = p.african
    ? <Link to={`/country/${countrySlugOf(p.african.iso)}/club/${clubSlug(p.african.name)}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--blue)" }}><ClubCrest iso={p.african.iso} name={p.african.name} size={16} />{p.club}</Link>
    : <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{p.host && <FlagImg src={hostFlagUrl(p.host.iso)} />}{p.club ?? "—"}</span>;
  const real = p.african ? leagueReal?.[clubSlug(p.african.name)]?.[playerSlug(p.name)] ?? null : null;
  const profile = nationalPlayerProfile({ p, iso, gender, real });
  const leaguePlayers = Object.entries(africanSquads ?? {}).flatMap(([c, v]) => (v.squad ?? []).map((row) => ({ ...toPlayer(row), club: c })));
  const agent = p.african && leaguePlayers.length ? agentOfPlayer(p.african.iso, leaguePlayers, p.name, p.african.name) : null;
  const goalsPerCap = p.caps ? (p.goals / p.caps).toFixed(2) : "—";
  const TABS = [
    { id: "overview", label: t("abroadHub.tabs.overview", "Overview"), icon: "🏠" },
    { id: "squad", label: t("abroadHub.tabs.squad", "National team"), icon: "🛡" },
    { id: "competitions", label: t("nationalTeams.tabs.competitions", "Competitions"), icon: "🌍" },
    ...(sameClub.length ? [{ id: "club", label: t("abroadHub.tabs.club", "Their club"), icon: "🏟" }] : []),
  ];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview";

  return (
    <div>
      <PersonHeader
        photo={photo ? <img src={photo.url} alt={p.name} title={photo.credit ? `${t("player.photoBy", "Photo")}: ${photo.credit}` : undefined} /> : <Silhouette shirt={SHIRT[gender]} />}
        name={p.name}
        star={<><FavoriteStar kind="player" refId={`/national-teams/${iso}/player/${slug}${gender === "women" ? "?gender=women" : ""}`} to={`/national-teams/${iso}/player/${slug}${gender === "women" ? "?gender=women" : ""}`} label={p.name} sub={nationalityName(iso, lang)} iso={iso} gender={gender} />{/* En Comparar: por su clave si juega fuera; si juega en África, por su nombre (su ficha de liga) */}<CompareLink player={p.host ? `nt|${iso}|${gender}|${slug}` : p.name} name={p.name} /></>}
        lines={[
          <Link key="nt" to={teamPath} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "inherit" }}><NationalCrest iso={iso} gender={gender} size={16} />{nationalityName(iso, lang)} · {t(`nationalTeams.gender.${gender}`)}</Link>,
          <span key="club">{clubNode}</span>,
        ]}
        badges={<>
          {p.pos && <Badge variant="blue">{t(`pages.countryClub.pos.${p.pos}`)}</Badge>}
          {p.captain && <Badge variant="gold">{t("pages.player.captain", "Captain")}</Badge>}
          <Badge variant="dim">{p.host ? t("abroadHub.playsAbroad", "Plays abroad") : t("abroadHub.playsInAfrica", "Plays in Africa")}</Badge>
        </>}
        stats={[
          { label: t("abroadHub.age", "Age"), value: age ?? "—", sub: p.born ? formatDayMonthYear(p.born) : null },
          { label: t("abroadHub.caps", "Caps"), value: p.caps ?? 0, color: "var(--green)" },
          { label: t("abroadHub.goals", "Goals"), value: p.goals ?? 0, sub: t("abroadHub.perCap", { v: goalsPerCap, defaultValue: "{{v}} per match" }) },
          { label: t("abroadHub.shirt", "Shirt number"), value: p.no ?? "—" },
          { label: t("abroadHub.leagueCountry", "Club country"), value: p.host ? <FlagImg src={hostFlagUrl(p.host.iso)} w={34} /> : <NationalCrest iso={p.african?.iso ?? iso} size={28} />, sub: p.host ? hostName(p.host.iso, lang) : p.african ? nationalityName(p.african.iso, lang) : null },
          { label: t("abroadHub.marketValue", "Market value"), value: formatEuros(p.value), color: "var(--gold)" },
        ]}
        aside={<>
          <div className="ch-lbl">{t("abroadHub.nationalTeam", "National team")}</div>
          <Link to={teamPath}><NationalCrest iso={iso} gender={gender} size={72} /></Link>
          <div style={{ fontWeight: 900, marginTop: 6, textTransform: "uppercase", textAlign: "center" }}>{nationalityName(iso, lang)}</div>
          {team?.nickname && <div className="ch-split">{team.nickname}</div>}
        </>}
      />

      <div className="wrap">
        <div style={{ marginBottom: 12 }}></div>
        <TabBar tabs={TABS} active={tab} />

        {tab === "overview" && (
          <div className="ov-grid ov-side-left">
            <div style={{ minWidth: 0 }}>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={`🛡 ${t("abroadHub.nationalTeam", "National team")}`} />
              <CardBody>
                <InfoList rows={[
                  { k: t("abroadHub.nationalTeam", "National team"), v: <Link to={teamPath} style={{ color: "var(--blue)" }}>{nationalityName(iso, lang)}</Link> },
                  { k: t("abroadHub.caps", "Caps"), v: String(p.caps ?? 0) },
                  { k: t("abroadHub.goals", "Goals"), v: String(p.goals ?? 0) },
                  { k: t("abroadHub.shirt", "Shirt number"), v: p.no != null ? String(p.no) : "—" },
                  ...(team?.coach ? [{ k: t("abroadHub.coach", "Head coach"), v: team.coach }] : []),
                  { k: t("abroadHub.calledUp", "Called up"), v: t("abroadHub.nPlayers", { count: mates.length + 1, defaultValue: "{{count}} players" }) },
                ]} />
              </CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("player.contract", "Contract & value")} />
              <CardBody>
                <InfoList rows={[
                  { k: t("abroadHub.club", "Club"), v: clubNode },
                  { k: t("abroadHub.leagueCountry", "Club country"), v: p.host ? hostName(p.host.iso, lang) : p.african ? nationalityName(p.african.iso, lang) : "—" },
                  ...(p.host ? [{ k: t("abroadHub.region", "Region"), v: <Link to={`/abroad/${p.host.region}${gender === "women" ? "?gender=women" : ""}`} style={{ color: "var(--blue)" }}>{t(`abroadHub.regions.${p.host.region}`)}</Link> }] : []),
                  { k: t("abroadHub.marketValue", "Market value"), v: formatEuros(p.value), vClassName: "gold" },
                ]} />
              </CardBody>
            </Card>
            </div>
            <div>
              <PlayerProfileCard p={profile} agent={agent ? { name: agent.name, to: agentPath(p.african.iso, agent.id) } : null} />
            </div>
          </div>
        )}

        {tab === "squad" && <div className="player-grid">{mates.sort((a, b) => b.caps - a.caps).map((x) => <NationalPlayerTile key={x.slug} p={x} />)}</div>}

        {tab === "competitions" && <IntlParticipation entries={participationOf(iso, { kind: "national", gender })} teamKey={iso} />}

        {tab === "club" && (
          <>
            <div className="squad-pos-lbl">{t("abroadHub.sameClub", { club: p.club, defaultValue: "Other African internationals at {{club}}" })}</div>
            <div className="player-grid" style={{ marginBottom: 16 }}>{sameClub.map((x) => <NationalPlayerTile key={`${x.nation}-${x.slug}`} p={x} />)}</div>
            {sameHost.length > 0 && (
              <>
                <div className="squad-pos-lbl">{t("abroadHub.sameHost", { country: hostName(p.host.iso, lang), defaultValue: "Teammates who also play in {{country}}" })}</div>
                <div className="player-grid">{sameHost.map((x) => <NationalPlayerTile key={x.slug} p={x} />)}</div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default NationalPlayerPage;
