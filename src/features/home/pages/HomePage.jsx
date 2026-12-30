import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import AfricaMap, { AfricaMapWithoutGlobe } from "../../map/components/AfricaMap";
import MapErrorBoundary from "../../map/components/MapErrorBoundary";
import Sidebar from "../../sidebar/components/Sidebar";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon from "../../../components/atoms/Icon";
import { useFeaturedTeams, useTeams } from "../../teams/hooks/useTeams";

/**
 * Home — interactive map + platform sidebar (FAS mockup layout).
 * The 3D globe (AfricaMap, react-globe.gl) is intentionally left unchanged and
 * simply placed inside the mockup's `map-area`.
 *
 * Bajo el mapa se muestra una franja de "equipos destacados" que consume la API
 * real (`useFeaturedTeams`). Es aditiva: si la API no devuelve filas (BD vacía)
 * no se renderiza nada, así que la home queda igual que antes.
 */
const HomePage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const handleCountrySelect = (country) => {
    if (country) dispatch(setSelectedCountry(country));
  };

  const featured = useFeaturedTeams({ page: 1, limit: 12 });
  const teams = useTeams({ page: 1, limit: 300 });
  const teamName = (id) => teams.data?.items?.find((tm) => tm.id === id)?.name ?? "Team";
  const activeFeatured = (featured.data?.items ?? []).filter((f) => f.isActive !== false);

  return (
    <>
      <div className="map-hero">
        <div className="map-area">
          {/* Si el mapa falla por completo, la portada sigue usable: buscador + lista de países */}
          <MapErrorBoundary fallback={<AfricaMapWithoutGlobe />}>
            <AfricaMap onCountrySelect={handleCountrySelect} />
          </MapErrorBoundary>
        </div>
        <Sidebar />
      </div>

      {activeFeatured.length > 0 && (
        <div className="wrap" style={{ marginTop: 18 }}>
          <div style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 800, marginBottom: 12 }}>
            {t("home.featuredTeams", "Featured teams")}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 12 }}>
            {activeFeatured.map((f) => (
              <Card key={f.id}>
                <CardBody style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ fontSize: 26 }}><Icon name="⭐" size={26} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {teamName(f.teamId)}
                    </div>
                    {f.featuredReason && (
                      <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{f.featuredReason}</div>
                    )}
                  </div>
                  <Badge variant="gold"><Icon name="★" size={13} /></Badge>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default HomePage;
