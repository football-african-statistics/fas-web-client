import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { favoritesForUser, removeFavorite } from "../../../app/slices/dataSlice";

/** Favoritos / entidades seguidas por el usuario. Mock (dataSlice.favorites). */
const FavoritesPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const favorites = useSelector((s) => favoritesForUser(s, user?.email));

  return (
    <>
      <DashboardTopbar title={t("favorites.title", "Favorites")} subtitle={user?.email} />
      <DashSection id="favorites" title={t("favorites.following", "You follow")} icon="⭐">
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={favorites}
            onDelete={(r) => dispatch(removeFavorite(r.id))}
            empty="You aren't following anything yet — use the Follow button on any club, player or league."
            columns={[
              { key: "kind", label: "Type", align: "center", render: (r) => <Badge variant="blue">{r.kind}</Badge> },
              { key: "label", label: "Name" },
            ]}
          />
        </Card>
      </DashSection>
    </>
  );
};

export default FavoritesPage;
