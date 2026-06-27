import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { africaMapData } from "../data/africaMapData";
import CountrySearch from "../../sidebar/components/CountrySearch";
import Globe from "react-globe.gl";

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
  nigeria: { lat: 9.0820, lng: 8.6753 },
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
  "south-sudan": { lat: 6.877, lng: 31.307 }
};

const getCountryId = (properties) => {
  const name = (properties.NAME || properties.ADMIN || properties.name || "").toLowerCase();
  if (name.includes("democratic republic of the congo") || name.includes("dem. rep. congo") || name.includes("drc")) return "drc";
  if (name.includes("côte d'ivoire") || name.includes("cote d'ivoire") || name.includes("ivory coast")) return "ivory-coast";
  if (name.includes("central african republic")) return "car";
  if (name.includes("swaziland")) return "eswatini";
  if (name.includes("south africa")) return "south-Functional";
  if (name.includes("south-africa") || name.includes("south africa")) return "south-africa";
  if (name.includes("burkina faso")) return "burkina-faso";
  if (name.includes("equatorial guinea")) return "equatorial-guinea";
  if (name.includes("south sudan")) return "south-sudan";
  if (name.includes("western sahara")) return "western-sahara";
  if (name.includes("guinea-bissau") || name.includes("guinea bissau")) return "guinea-bissau";
  return name.replace(/\s+/g, "-");
};

const AfricaMap = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const selectedCountry = useSelector((state) => state.country.selectedCountry);
  const searchTerm = useSelector((state) => state.country.searchTerm);
  const [countriesGeoJson, setCountriesGeoJson] = useState({ features: [] });
  const [hoveredPolygon, setHoveredPolygon] = useState(null);
  
  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });

  // Escuchar el tamaño del contenedor para hacerlo responsivo
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: width || 600,
          height: height > 200 ? height : 500
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Cargar datos GeoJSON mundiales
  useEffect(() => {
    fetch("https://vasturiano.github.io/react-globe.gl/example/datasets/ne_110m_admin_0_countries.geojson")
      .then((res) => res.json())
      .then((data) => {
        setCountriesGeoJson(data);
      })
      .catch((err) => console.error("Error loading GeoJSON:", err));
  }, []);

  // Configuración de la vista inicial y bloqueo de rotación horizontal/vertical alrededor de África
  const handleGlobeReady = () => {
    if (globeRef.current) {
      const controls = globeRef.current.controls();
      
      // Desactivar auto-rotación completa
      controls.autoRotate = false;
      controls.enableZoom = true;
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      
      // Limitar rotación horizontal (Azimuth) alrededor de África (longitud ~16 / radianes ~0.28)
      // Evita dar la vuelta completa al mundo
      controls.minAzimuthAngle = -0.6; // límite izquierdo
      controls.maxAzimuthAngle = 1.2;  // límite derecho
      
      // Limitar rotación vertical (Polar) para mantener centrado el ecuador
      controls.minPolarAngle = 1.1; // límite superior
      controls.maxPolarAngle = 1.9; // límite inferior

      // Limitar la distancia del zoom
      controls.minDistance = 150;
      controls.maxDistance = 350;
      
      // Enfocar en África
      globeRef.current.pointOfView({ lat: 2.0, lng: 16.0, altitude: 1.8 });
    }
  };

  // Reaccionar a la selección de país desde el Sidebar
  useEffect(() => {
    if (!selectedCountry || !globeRef.current) return;
    const coords = countryCoords[selectedCountry.id];
    if (coords) {
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: 1.5 }, 1200);
    }
  }, [selectedCountry]);

  // Reaccionar a búsquedas del usuario
  useEffect(() => {
    if (!searchTerm || !globeRef.current) return;
    const matchedKey = Object.keys(countryCoords).find(key => 
      key.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (africaMapData.countries[key] && africaMapData.countries[key].name.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    if (matchedKey) {
      const coords = countryCoords[matchedKey];
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: 1.5 }, 1200);
      
      const data = africaMapData.countries[matchedKey];
      if (data) {
        dispatch(setSelectedCountry(data));
      }
    }
  }, [searchTerm, dispatch]);

  const handlePolygonClick = (polygon) => {
    const isAfrica = polygon.properties.CONTINENT === "Africa" || polygon.properties.continent === "Africa";
    if (!isAfrica) return;

    const countryId = getCountryId(polygon.properties);
    const data = africaMapData.countries[countryId];
    if (data) {
      dispatch(setSelectedCountry(data));
    }
  };

  // Renderizar tooltip personalizado con HTML
  const getTooltipHtml = (polygon) => {
    const isAfrica = polygon.properties.CONTINENT === "Africa" || polygon.properties.continent === "Africa";
    if (!isAfrica) {
      return `
        <div style="
          background: rgba(12, 22, 37, 0.95);
          border: 1px solid rgba(255,255,255,0.08);
          padding: 6px 10px;
          color: rgba(255,255,255,0.7);
          font-family: sans-serif;
          font-size: 10px;
          border-radius: 6px;
        ">
          ${polygon.properties.NAME || polygon.properties.name}
        </div>
      `;
    }

    const countryId = getCountryId(polygon.properties);
    const data = africaMapData.countries[countryId];
    if (!data) {
      return `
        <div style="
          background: rgba(12, 22, 37, 0.95);
          border: 1px solid rgba(255,255,255,0.08);
          padding: 6px 10px;
          color: white;
          font-family: sans-serif;
          font-size: 10px;
          border-radius: 6px;
        ">
          ${polygon.properties.NAME || polygon.properties.name}
        </div>
      `;
    }

    return `
      <div style="
        min-width: 170px;
        background: rgba(12, 22, 37, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 10px;
        color: white;
        font-family: sans-serif;
        box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        backdrop-filter: blur(8px);
      ">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <span style="font-size: 20px;">${data.flag}</span>
          <div>
            <div style="font-weight: 800; font-size: 11px; tracking-wide: 0.5px;">${data.name}</div>
            <div style="font-size: 8px; color: rgba(255,255,255,0.4); text-transform: uppercase; font-weight: 700;">${data.id}</div>
          </div>
        </div>
        <div style="font-size: 9px; display: flex; flex-direction: column; gap: 4px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 6px;">
          <div style="display: flex; justify-content: space-between;">
            <span style="color: rgba(255,255,255,0.4); font-weight: 700;">${t("map.clubs")}:</span>
            <span style="font-weight: 800;">${data.clubs}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: rgba(255,255,255,0.4); font-weight: 700;">${t("map.league")}:</span>
            <span style="font-weight: 800;">${data.league}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: rgba(255,255,255,0.4); font-weight: 700;">${t("map.afcon")}:</span>
            <span style="font-weight: 900; color: #00D46A;">${data.afcon}</span>
          </div>
        </div>
      </div>
    `;
  };

  if (!countriesGeoJson.features.length) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#050B14] text-white/50 min-h-[500px]">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#00D46A]/20 border-t-[#00D46A] rounded-full animate-spin"></div>
          <span className="text-xs font-bold tracking-widest uppercase text-white/40">{t("map.loading")}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col p-6 bg-[#050B14]" ref={containerRef}>
      {/* Fila del Título y Búsqueda */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 z-10">
        <h3 className="text-sm font-black text-white/55 tracking-wider uppercase flex items-center gap-2">
          {t("map.selectCountry")}
          <span className="inline-flex items-center px-2 py-0.5 bg-[#00D46A]/10 text-[#00D46A] rounded text-[9px] font-bold">
            {t("map.globe3d")}
          </span>
        </h3>
        <div className="w-full sm:w-72">
          <CountrySearch />
        </div>
      </div>

      {/* Contenedor del Globo 3D */}
      <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl bg-[#050b14]/50 border border-white/5 relative">
        <Globe
          ref={globeRef}
          width={dimensions.width}
          height={dimensions.height}
          
          // Renderizar con color sólido en lugar de textura fotográfica para eliminar contraluz y sombras oscuras
          globeColor="#080F1E"
          backgroundColor="rgba(0,0,0,0)"
          showAtmosphere={true}
          atmosphereColor="#00D46A"
          atmosphereAltitude={0.15}
          
          polygonsData={countriesGeoJson.features}
          
          polygonAltitude={(d) => {
            const isAfrica = d.properties.CONTINENT === "Africa" || d.properties.continent === "Africa";
            if (!isAfrica) return 0.002;
            
            const countryId = getCountryId(d.properties);
            const isSelected = selectedCountry?.id === countryId;
            const isHovered = hoveredPolygon === d;

            if (isSelected || countryId === "nigeria" || countryId === "cameroon") return 0.06;
            if (isHovered) return 0.04;
            return 0.02;
          }}
          
          polygonCapColor={(d) => {
            const isAfrica = d.properties.CONTINENT === "Africa" || d.properties.continent === "Africa";
            // Resto del mundo más visible y claro para dar escala mundial sin tapar África
            if (!isAfrica) return "rgba(255, 255, 255, 0.04)";

            const countryId = getCountryId(d.properties);
            const isSelected = selectedCountry?.id === countryId;
            const isHovered = hoveredPolygon === d;

            if (countryId === "nigeria") return "rgba(0, 212, 106, 0.35)";
            if (countryId === "cameroon") return "rgba(255, 184, 0, 0.35)";
            if (isSelected) return "rgba(0, 212, 106, 0.35)";
            if (isHovered) return "rgba(255, 255, 255, 0.25)";
            // Países africanos sólidos y claramente iluminados
            return "rgba(20, 38, 68, 0.9)";
          }}
          
          polygonSideColor={(d) => {
            const isAfrica = d.properties.CONTINENT === "Africa" || d.properties.continent === "Africa";
            if (!isAfrica) return "rgba(255, 255, 255, 0.01)";

            const countryId = getCountryId(d.properties);
            const isSelected = selectedCountry?.id === countryId;

            if (countryId === "nigeria" || isSelected) return "rgba(0, 212, 106, 0.45)";
            if (countryId === "cameroon") return "rgba(255, 184, 0, 0.45)";
            return "rgba(24, 43, 73, 0.5)";
          }}
          
          polygonStrokeColor={(d) => {
            const isAfrica = d.properties.CONTINENT === "Africa" || d.properties.continent === "Africa";
            if (!isAfrica) return "rgba(255, 255, 255, 0.08)";

            const countryId = getCountryId(d.properties);
            const isSelected = selectedCountry?.id === countryId;
            const isHovered = hoveredPolygon === d;

            if (countryId === "nigeria" || isSelected) return "#00D46A";
            if (countryId === "cameroon") return "#FFB800";
            if (isHovered) return "#FFFFFF";
            return "#2A4A7F"; // Bordes más claros y visibles para África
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
