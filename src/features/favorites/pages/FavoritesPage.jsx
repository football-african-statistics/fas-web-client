import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectFavorites, favoritesOf } from "../../../app/slices/dataSlice";
import ClubCrest from "../../country/components/ClubCrest";
import { Flag } from "../../country/components/CountryBrowse";
import NationalCrest from "../../nationalTeams/components/NationalCrest";
import FavoriteStar from "../components/FavoriteStar";
import { IconText } from "../../../components/atoms/Icon";

/** Grupos de la página, en este orden; lo que no encaje va a "Otros". */
const GROUPS = [
  { kind: "player", icon: "👤", label: "Players" },
  { kind: "club", icon: "🛡️", label: "Clubs" },
  { kind: "national", icon: "🏳️", label: "National teams" },
  { kind: "coach", icon: "📋", label: "Coaches" },
  { kind: "referee", icon: "🟨", label: "Referees" },
  { kind: "agent", icon: "💼", label: "Agents" },
];

const Icon = ({ f }) => {
  if (!f.iso) return null;
  if (f.kind === "club") return <ClubCrest iso={f.iso} name={f.label} size={22} />;
  if (f.club) return <ClubCrest iso={f.iso} name={f.club} size={22} />;
  if (f.gender) return <NationalCrest iso={f.iso} gender={f.gender ?? "men"} size={22} />;
  return <Flag iso={f.iso} />;
};
Icon.propTypes = { f: PropTypes.object.isRequired };

/**
 * Favoritos: jugadores, clubes, selecciones, entrenadores y árbitros marcados
 * con la estrella de su ficha (FavoriteStar). Pública: sin cuenta se guardan en
 * este navegador. Cada uno enlaza a su ficha y se quita con su estrella.
 */
const FavoritesPage = () => {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const all = useSelector(selectFavorites);
  const favorites = favoritesOf(all, user?.email).slice().sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")));
  const known = GROUPS.map((g) => g.kind);
  const groups = [...GROUPS, { kind: "other", icon: "⭐", label: "Other" }]
    .map((g) => ({ ...g, list: favorites.filter((f) => (g.kind === "other" ? !known.includes(f.kind) : f.kind === g.kind)) }))
    .filter((g) => g.list.length);

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        title={`⭐ ${t("favorites.title", "Favourites")}`}
        subtitle={isAuthenticated ? t("favorites.sub", "Players, clubs, national teams, coaches and referees you marked with ☆") : t("favorites.subGuest", "Saved in this browser. Players, clubs, national teams, coaches and referees you marked with ☆")}
      />
      <div className="wrap">
        {groups.length === 0 && <div className="dash-empty"><IconText text={t("favorites.empty", "You have no favourites yet: tap ☆ next to the name of a player, club, national team, coach or referee.")} size={14} /></div>}
        <div className="fav-groups">
          {groups.map((g) => (
            <Card key={g.kind}>
              <CardHead title={`${g.icon} ${t(`favorites.kind.${g.kind}`, g.label)}`} right={<Badge variant="green">{g.list.length}</Badge>} />
              <CardBody>
                {g.list.map((f) => (
                  <div key={f.id} className="fav-row">
                    <Icon f={f} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      {f.to ? <Link to={f.to} className="fav-name">{f.label}</Link> : <span className="fav-name">{f.label}</span>}
                      {f.sub && <span className="fav-sub">{f.sub}</span>}
                    </span>
                    <FavoriteStar
                      kind={f.kind}
                      refId={f.refId}
                      label={f.label}
                      to={f.to}
                      sub={f.sub}
                      iso={f.iso}
                      gender={f.gender}
                      club={f.club}
                      competitionId={f.competitionId}
                      teamId={f.teamId}
                      playerId={f.playerId}
                      size={18}
                    />
                  </div>
                ))}
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FavoritesPage;
