import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { AFRICA_COUNTRY_LIST } from "../data/africaCountries";
import { useAfricaCountries } from "../hooks/useAfricaCountries";
import { isAfricanFeature, resolveCountry } from "../utils/mapHelpers";
import CountrySearch from "../../sidebar/components/CountrySearch";
import Globe from "react-globe.gl";

/** Coordenadas para volar la cámara al país (por slug). Parcial: sin match no hay vuelo. */
const countryCoords = {
  morocco: { lat: 31.7917, lng: -7.0926 },
  algeria: { lat: 28.0339, lng: 1.6596 },
  tunisia: { lat: 33.8869, lng: 9.5375 },
  libya: { lat: 26.3351, lng: 17.2283 },
  egypt: { lat: 26.8206, lng: 30.8025 },
  mauritania: { lat: 21.0079, lng: -10.9408 },
  mali: { lat: 17.5707, lng: -3.9962 },
  niger: { lat: 17.6078, lng: 8.0817 },
  chad: { lat: 15.4542, lng: 18.7322 },
  sudan: { lat: 12.8628, lng: 30.2176 },
  senegal: { lat: 14.4974, lng: -14.4524 },
  "burkina-faso": { lat: 12.2383, lng: -1.5616 },
  nigeria: { lat: 9.082, lng: 8.6753 },
  cameroon: { lat: 7.3697, lng: 12.3547 },
  "ivory-coast": { lat: 7.54, lng: -5.5471 },
  ghana: { lat: 7.9465, lng: -1.0232 },
  ethiopia: { lat: 9.145, lng: 40.4897 },
  uganda: { lat: 1.3733, lng: 32.2903 },
  kenya: { lat: -0.0236, lng: 37.9062 },
  drc: { lat: -4.0383, lng: 21.7587 },
  tanzania: { lat: -6.369, lng: 34.8888 },
  angola: { lat: -11.2027, lng: 17.8739 },
  zambia: { lat: -13.1339, lng: 27.8493 },
  zimbabwe: { lat: -19.0154, lng: 29.1549 },
  namibia: { lat: -22.9576, lng: 18.4904 },
  botswana: { lat: -22.3285, lng: 24.6849 },
  "south-africa": { lat: -30.5595, lng: 22.9375 },
  madagascar: { lat: -18.7669, lng: 46.8691 },
  somalia: { lat: 5.1521, lng: 46.1996 },
  "south-sudan": { lat: 6.877, lng: 31.307 },
};

const AfricaMap = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const selectedCountry = useSelector((state) => state.country.selectedCountry);
  const searchTerm = useSelector((state) => state.country.searchTerm);

  // Datos de país (API continentMap con fallback a los 54 locales), por ISO.
  const { byIso } = useAfricaCountries();

  const [countriesGeoJson, setCountriesGeoJson] = useState({ features: [] });
  const [hoveredPolygon, setHoveredPolygon] = useState(null);

  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });

  // Hacer el globo responsivo al tamaño del contenedor (móvil y desktop).
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: width || 600,
          height: height > 200 ? height : 500,
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Cargar el GeoJSON mundial (fronteras de todos los países, incluidos los 54 africanos).
  useEffect(() => {
    fetch("https://vasturiano.github.io/react-globe.gl/example/datasets/ne_110m_admin_0_countries.geojson")
      .then((res) => res.json())
      .then((data) => setCountriesGeoJson(data))
      .catch((err) => console.error("Error loading GeoJSON:", err));
  }, []);

  // Vista inicial centrada en África + límites de rotación/zoom.
  const handleGlobeReady = () => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;
    controls.enableZoom = true;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minAzimuthAngle = -0.6;
    controls.maxAzimuthAngle = 1.2;
    controls.minPolarAngle = 1.1;
    controls.maxPolarAngle = 1.9;
    controls.minDistance = 150;
    controls.maxDistance = 350;
    globeRef.current.pointOfView({ lat: 2.0, lng: 16.0, altitude: 1.8 });
  };

  // Slug del país seleccionado. Acepta tanto la forma nueva (`slug`, la que emite
  // el mapa) como la del dataset del sidebar (`id`, que ya es el slug).
  const selectedKey = selectedCountry?.slug || selectedCountry?.id || null;

  // Volar al país seleccionado desde el Sidebar.
  useEffect(() => {
    if (!selectedKey || !globeRef.current) return;
    const coords = countryCoords[selectedKey];
    if (coords) {
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: 1.5 }, 1200);
    }
  }, [selectedKey]);

  // Reaccionar a búsquedas del usuario (vuela y selecciona el país).
  useEffect(() => {
    if (!searchTerm || !globeRef.current) return;
    const term = searchTerm.toLowerCase();
    const match = AFRICA_COUNTRY_LIST.find(
      (c) => c.slug.includes(term) || c.name.toLowerCase().includes(term),
    );
    if (!match) return;
    const coords = countryCoords[match.slug];
    if (coords) {
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: 1.5 }, 1200);
    }
    dispatch(setSelectedCountry(byIso[match.iso] || match));
  }, [searchTerm, dispatch, byIso]);

  // Clic en un país → seleccionar y navegar a su página.
  const handlePolygonClick = (polygon) => {
    const country = resolveCountry(polygon.properties, byIso);
    if (!country) return;
    dispatch(setSelectedCountry(country));
    if (country.slug) navigate(`/country/${country.slug}`);
  };

  // Tooltip: bandera + nombre + clubs / jugadores / divisiones.
  const getTooltipHtml = (polygon) => {
    const isAfrica = isAfricanFeature(polygon.properties);
    const bareName = polygon.properties.NAME || polygon.properties.name || "";
    const country = resolveCountry(polygon.properties, byIso);

    if (!isAfrica || !country) {
      return `
        <div style="background: rgba(12, 22, 37, 0.95); border: 1px solid rgba(255,255,255,0.08); padding: 6px 10px; color: rgba(255,255,255,0.7); font-family: sans-serif; font-size: 10px; border-radius: 6px;">
          ${bareName}
        </div>
      `;
    }

    const row = (label, value, color) => `
      <div style="display: flex; justify-content: space-between; gap: 16px;">
        <span style="color: rgba(255,255,255,0.4); font-weight: 700;">${label}:</span>
        <span style="font-weight: 800; ${color ? `color:${color};` : ""}">${value}</span>
      </div>
    `;

    return `
      <div style="min-width: 180px; background: rgba(12, 22, 37, 0.95); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 10px; color: white; font-family: sans-serif; box-shadow: 0 10px 25px rgba(0,0,0,0.5); backdrop-filter: blur(8px);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <span style="font-size: 20px;">${country.flag || ""}</span>
          <div>
            <div style="font-weight: 800; font-size: 11px;">${country.name}</div>
            <div style="font-size: 8px; color: rgba(255,255,255,0.4); text-transform: uppercase; font-weight: 700;">${country.iso}</div>
          </div>
        </div>
        <div style="font-size: 9px; display: flex; flex-direction: column; gap: 4px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 6px;">
          ${row(t("map.clubs"), country.clubs ?? 0)}
          ${row(t("map.players"), country.players ?? 0)}
          ${row(t("map.divisions"), country.divisions ?? 0, "#00D46A")}
        </div>
        <div style="font-size: 8px; color: rgba(255,255,255,0.35); margin-top: 8px; text-transform: uppercase; font-weight: 700; letter-spacing: .5px;">
          ${t("map.clickToExplore")}
        </div>
      </div>
    `;
  };

  if (!countriesGeoJson.features.length) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center min-h-[500px]" style={{ background: "var(--bg)", color: "var(--text3)" }}>
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#00D46A]/20 border-t-[#00D46A] rounded-full animate-spin"></div>
          <span className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--text2)" }}>{t("map.loading")}</span>
        </div>
      </div>
    );
  }

  const polygonSlug = (d) => resolveCountry(d.properties, byIso)?.slug;

  return (
    <div className="relative w-full h-full flex flex-col p-6" style={{ background: "var(--bg)" }} ref={containerRef}>
      {/* Título + búsqueda */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 z-10">
        <h3 className="text-sm font-black tracking-wider uppercase flex items-center gap-2" style={{ color: "var(--text2)" }}>
          {t("map.selectCountry")}
          <span className="inline-flex items-center px-2 py-0.5 bg-[#00D46A]/10 text-[#00D46A] rounded text-[9px] font-bold">
            {t("map.globe3d")}
          </span>
        </h3>
        <div className="w-full sm:w-72">
          <CountrySearch />
        </div>
      </div>

      {/* Globo 3D */}
      <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl relative" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
        <Globe
          ref={globeRef}
          width={dimensions.width}
          height={dimensions.height}
          globeColor="#080F1E"
          backgroundColor="rgba(0,0,0,0)"
          showAtmosphere={true}
          atmosphereColor="#00D46A"
          atmosphereAltitude={0.15}
          polygonsData={countriesGeoJson.features}
          polygonAltitude={(d) => {
            if (!isAfricanFeature(d.properties)) return 0.002;
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            const isHovered = hoveredPolygon === d;
            if (isSelected) return 0.06;
            if (isHovered) return 0.04;
            return 0.02;
          }}
          polygonCapColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.04)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            const isHovered = hoveredPolygon === d;
            if (isSelected) return "rgba(0, 212, 106, 0.35)";
            if (isHovered) return "rgba(255, 255, 255, 0.25)";
            return "rgba(20, 38, 68, 0.9)";
          }}
          polygonSideColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.01)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            if (isSelected) return "rgba(0, 212, 106, 0.45)";
            return "rgba(24, 43, 73, 0.5)";
          }}
          polygonStrokeColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.08)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            const isHovered = hoveredPolygon === d;
            if (isSelected) return "#00D46A";
            if (isHovered) return "#FFFFFF";
            return "#2A4A7F";
          }}
          polygonLabel={getTooltipHtml}
          onPolygonClick={handlePolygonClick}
          onPolygonHover={setHoveredPolygon}
          onGlobeReady={handleGlobeReady}
        />
      </div>
    </div>
  );
};

export default AfricaMap;
