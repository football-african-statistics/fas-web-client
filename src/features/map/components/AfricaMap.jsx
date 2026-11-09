import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { AFRICA_COUNTRY_LIST } from "../data/africaCountries";
import { COUNTRY_CENTROIDS, flagUrl } from "../data/countryCentroids";
import { flagMaterial } from "../utils/flagMaterials";
import { useAfricaCountries } from "../hooks/useAfricaCountries";
import { isAfricanFeature, resolveCountry, isOnVisibleSide, fitAltitude } from "../utils/mapHelpers";
import CountrySearch from "../../sidebar/components/CountrySearch";
import Globe from "react-globe.gl";

/** slug → ISO, para volar la cámara al país seleccionado desde el sidebar o la búsqueda. */
const ISO_BY_SLUG = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.slug, c.iso]));
const coordsForSlug = (slug) => COUNTRY_CENTROIDS[ISO_BY_SLUG[slug]];

/**
 * Marcador de un país sin polígono en el mapa (estados insulares): un punto que
 * al pasar el ratón se convierte en su bandera. Se puede pulsar para ir a la
 * página del país. Los demás países no llevan marcador: su bandera aparece
 * cubriendo el polígono solo durante el hover.
 *
 * El renderizador CSS2D reescribe el `transform` del elemento raíz en cada
 * fotograma para colocarlo (ya centrado en el punto), así que la raíz es un
 * contenedor y el cambio punto → bandera se aplica al botón interior.
 */
const DOT_STYLE = { width: "12px", height: "12px", borderRadius: "50%", border: "2px solid #FFFFFF", background: "#00D46A" };
const FLAG_STYLE = { width: "36px", height: "24px", borderRadius: "3px", border: "1px solid rgba(255,255,255,0.8)", background: "#0C1625" };

/** Hover sobre un marcador de isla: el punto se convierte en la bandera del país. */
const highlightMarker = (el, on) => {
  const btn = el.firstChild;
  Object.assign(btn.style, on ? FLAG_STYLE : DOT_STYLE);
  btn.firstChild.style.display = on ? "block" : "none";
};

const createIslandMarker = (country, { selected, onClick }) => {
  const root = document.createElement("div");
  root.dataset.iso = country.iso;
  root.style.transition = "opacity .25s ease";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.title = country.name;
  btn.setAttribute("aria-label", country.name);
  btn.dataset.iso = country.iso;
  Object.assign(btn.style, {
    pointerEvents: "auto",
    cursor: "pointer",
    padding: "0",
    display: "block",
    overflow: "hidden",
    boxShadow: selected ? "0 0 0 3px rgba(0,212,106,0.45), 0 2px 6px rgba(0,0,0,0.6)" : "0 2px 6px rgba(0,0,0,0.6)",
    transition: "width .15s ease, height .15s ease, border-radius .15s ease",
    ...DOT_STYLE,
  });
  const img = document.createElement("img");
  img.src = flagUrl(country.iso);
  img.alt = "";
  img.draggable = false;
  Object.assign(img.style, { width: "100%", height: "100%", objectFit: "cover", display: "none" });
  btn.appendChild(img);
  // El propio marcador gestiona su hover (punto → bandera): no depende de React.
  btn.addEventListener("mouseenter", () => highlightMarker(root, true));
  btn.addEventListener("mouseleave", () => highlightMarker(root, false));
  btn.addEventListener("click", (e) => { e.stopPropagation(); onClick(country); });
  root.appendChild(btn);
  return root;
};

/** Los marcadores del lado oculto del globo se desvanecen y dejan de ser clicables. */
const setFlagVisibility = (el, isVisible) => {
  el.style.opacity = isVisible ? "1" : "0";
  const btn = el.firstChild;
  if (btn) btn.style.pointerEvents = isVisible ? "auto" : "none";
};

/* La visibilidad de los marcadores la calcula AfricaMap (isOnVisibleSide): el cálculo
   interno de three-globe depende del momento en que se ejecuta y a veces las oculta
   todas hasta que se mueve la cámara. Este modificador vacío lo desactiva. */
const keepLibraryVisibility = () => {};

/**
 * Cámara (altitud en radios del globo). La vista inicial encuadra África llenando
 * la caja; al seleccionar un país se acerca más, y el zoom permite llegar muy
 * cerca para distinguir los países pequeños (África occidental, islas).
 */
const INITIAL_POV = { lat: 1.5, lng: 17.0, altitude: 1.3 };
const FOCUS_ALTITUDE = 0.6;
const GLOBE_RADIUS = 100; // radio del globo en unidades de three-globe
const MIN_ALTITUDE = 0.12;
const MAX_ALTITUDE = 2.8;
/** Proporción (ancho/alto) de la caja para la que está pensada INITIAL_POV.altitude. */
const REFERENCE_ASPECT = 1.1; // África (con sus islas) es casi tan ancha como alta
const initialAltitude = (box) => fitAltitude(box, { base: INITIAL_POV.altitude, referenceAspect: REFERENCE_ASPECT, max: MAX_ALTITUDE });

/* Altura (en radios del globo) de los polígonos africanos y de los marcadores. */
const ALT = { base: 0.02, selected: 0.06, hovered: 0.14 };
const FLAG_LIFT = 0.01;
const flagAltitude = (d) => (d.selected ? ALT.selected : ALT.base) + FLAG_LIFT;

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
  // Marcadores creados por el globo (para mostrarlos u ocultarlos según la cámara).
  // Es un conjunto y no un índice por país: en desarrollo (StrictMode) el globo se
  // monta dos veces y puede haber más de un elemento por isla.
  const markerElsRef = useRef(new Set());

  const globeBoxRef = useRef(null);
  const globeRef = useRef(null);
  // Mientras el usuario no mueva el globo (ni se vuele a un país), la vista
  // inicial se reajusta al tamaño de la caja.
  const viewTouchedRef = useRef(false);
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });

  // El globo ocupa toda su caja (ancho y alto), en móvil y escritorio. La caja solo
  // existe cuando ya cargó el GeoJSON (antes se muestra el estado de carga), así
  // que se observa a partir de ese momento.
  const geoLoaded = countriesGeoJson.features.length > 0;
  useEffect(() => {
    const box = globeBoxRef.current;
    if (!geoLoaded || !box) return undefined;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) setDimensions({ width: Math.round(width), height: Math.round(height) });
      }
    });
    resizeObserver.observe(box);
    return () => resizeObserver.disconnect();
  }, [geoLoaded]);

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
    controls.minAzimuthAngle = -0.75;
    controls.maxAzimuthAngle = 1.3;
    controls.minPolarAngle = 0.85; // la cámara llega hasta ~41°N (Magreb)
    controls.maxPolarAngle = 2.25; // y hasta ~39°S (Sudáfrica)
    controls.minDistance = GLOBE_RADIUS * (1 + MIN_ALTITUDE);
    controls.maxDistance = GLOBE_RADIUS * (1 + MAX_ALTITUDE);
    controls.addEventListener("start", () => { viewTouchedRef.current = true; });
    globeRef.current.pointOfView({ ...INITIAL_POV, altitude: initialAltitude(dimensions) });
  };

  useEffect(() => {
    if (viewTouchedRef.current || !globeRef.current?.controls) return;
    globeRef.current.pointOfView({ ...INITIAL_POV, altitude: initialAltitude(dimensions) });
  }, [dimensions]);

  // Slug del país seleccionado. Acepta tanto la forma nueva (`slug`, la que emite
  // el mapa) como la del dataset del sidebar (`id`, que ya es el slug).
  const selectedKey = selectedCountry?.slug || selectedCountry?.id || null;

  // Volar al país seleccionado desde el Sidebar.
  useEffect(() => {
    if (!selectedKey || !globeRef.current) return;
    const coords = coordsForSlug(selectedKey);
    if (coords) {
      viewTouchedRef.current = true;
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: FOCUS_ALTITUDE }, 1200);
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
    const coords = coordsForSlug(match.slug);
    if (coords) {
      viewTouchedRef.current = true;
      globeRef.current.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: FOCUS_ALTITUDE }, 1200);
    }
    dispatch(setSelectedCountry(byIso[match.iso] || match));
  }, [searchTerm, dispatch, byIso]);

  // Seleccionar un país y navegar a su página (clic en el polígono o en la bandera).
  const openCountry = useCallback((country) => {
    dispatch(setSelectedCountry(country));
    if (country.slug) navigate(`/country/${country.slug}`);
  }, [dispatch, navigate]);

  const handlePolygonClick = (polygon) => {
    const country = resolveCountry(polygon.properties, byIso);
    if (country) openCountry(country);
  };

  // Países con polígono en el GeoJSON: su bandera se pinta sobre el polígono en hover.
  const polygonIsos = useMemo(
    () => new Set(countriesGeoJson.features.map((f) => resolveCountry(f.properties, byIso)?.iso).filter(Boolean)),
    [countriesGeoJson, byIso],
  );

  // Marcadores (punto → bandera en hover) solo para los países sin polígono: las islas.
  const flagsData = useMemo(
    () => AFRICA_COUNTRY_LIST
      .filter((c) => COUNTRY_CENTROIDS[c.iso] && !polygonIsos.has(c.iso))
      .map((c) => ({
        country: byIso[c.iso] || c,
        ...COUNTRY_CENTROIDS[c.iso],
        selected: c.slug === selectedKey,
      })),
    [byIso, selectedKey, polygonIsos],
  );

  // País bajo el ratón: se eleva sobre el resto y su bandera cubre todo el país.
  const polygonIso = (d) => resolveCountry(d.properties, byIso)?.iso ?? null;
  const hoveredIso = hoveredPolygon ? polygonIso(hoveredPolygon) : null;
  const isHoveredPolygon = (d) => hoveredIso !== null && isAfricanFeature(d.properties) && polygonIso(d) === hoveredIso;

  // Crea el marcador y lo registra; nace visible u oculto según la cámara actual.
  const renderFlag = useCallback((d) => {
    const el = createIslandMarker(d.country, { selected: d.selected, onClick: openCountry });
    markerElsRef.current.add(el);
    setFlagVisibility(el, isOnVisibleSide(globeRef.current?.pointOfView?.(), d));
    return el;
  }, [openCountry]);

  // En cada fotograma en que cambia la cámara (arrastre, zoom o vuelo animado),
  // muestra solo los marcadores de la cara visible del globo.
  useEffect(() => {
    if (!countriesGeoJson.features.length) return undefined;
    let lastKey = "";
    let frame;
    const tick = () => {
      const pov = globeRef.current?.pointOfView?.();
      const markers = markerElsRef.current;
      if (pov) {
        const key = `${pov.lat.toFixed(2)}|${pov.lng.toFixed(2)}|${pov.altitude.toFixed(3)}|${markers.size}`;
        if (key !== lastKey) {
          lastKey = key;
          markers.forEach((el) => {
            // Descarta los marcadores que el globo ya quitó del DOM.
            if (el.dataset.attached && !el.isConnected) { markers.delete(el); return; }
            if (el.isConnected) el.dataset.attached = "true";
            setFlagVisibility(el, isOnVisibleSide(pov, COUNTRY_CENTROIDS[el.dataset.iso]));
          });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [countriesGeoJson]);

  // Tooltip: bandera + nombre + clubs / jugadores / divisiones. Fondo sólido (sin
  // transparencias) para que se lea bien sobre el globo y las banderas.
  const getTooltipHtml = (polygon) => {
    const isAfrica = isAfricanFeature(polygon.properties);
    const bareName = polygon.properties.NAME || polygon.properties.name || "";
    const country = resolveCountry(polygon.properties, byIso);

    if (!isAfrica || !country) {
      return `
        <div style="background: #0C1625; border: 1px solid #2A4A7F; padding: 6px 10px; color: #FFFFFF; font-family: sans-serif; font-size: 11px; border-radius: 6px;">
          ${bareName}
        </div>
      `;
    }

    const row = (label, value, color) => `
      <div style="display: flex; justify-content: space-between; gap: 20px;">
        <span style="color: #FFFFFF; font-weight: 700;">${label}</span>
        <span style="font-weight: 800; color: ${color || "#FFFFFF"};">${value}</span>
      </div>
    `;

    return `
      <div style="min-width: 200px; background: #0C1625; border: 1px solid #2A4A7F; border-radius: 12px; padding: 12px; color: #FFFFFF; font-family: sans-serif; box-shadow: 0 12px 30px rgba(0,0,0,0.7);">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
          <img src="${flagUrl(country.iso)}" alt="" style="width: 36px; height: 24px; object-fit: cover; border-radius: 3px; box-shadow: 0 1px 3px rgba(0,0,0,0.5);" />
          <div>
            <div style="font-weight: 800; font-size: 14px;">${country.name}</div>
            <div style="font-size: 11px; color: #FFFFFF; text-transform: uppercase; font-weight: 700;">${country.iso}</div>
          </div>
        </div>
        <div style="font-size: 12px; display: flex; flex-direction: column; gap: 6px; border-top: 1px solid #1E3354; padding-top: 8px;">
          ${row(t("map.clubs"), country.clubs ?? 0)}
          ${row(t("map.players"), country.players ?? 0)}
          ${row(t("map.divisions"), country.divisions ?? 0, "#00D46A")}
        </div>
        <div style="font-size: 10px; color: #00D46A; margin-top: 10px; text-transform: uppercase; font-weight: 700; letter-spacing: .5px;">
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
    <div className="relative w-full h-full flex flex-col p-3 sm:p-6" style={{ background: "var(--bg)" }}>
      {/* Título + búsqueda */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 z-10">
        <h3 className="text-sm font-black tracking-wider uppercase flex items-center gap-2" style={{ color: "var(--text2)" }}>
          {t("map.selectCountry")}
          <span className="inline-flex items-center px-2 py-0.5 bg-[#00D46A]/10 text-[#00D46A] rounded text-[11px] font-bold">
            {t("map.globe3d")}
          </span>
        </h3>
        <div className="w-full sm:w-72">
          <CountrySearch />
        </div>
      </div>

      {/* Globo 3D */}
      <div ref={globeBoxRef} className="africa-globe flex-1 flex items-center justify-center overflow-hidden rounded-xl relative" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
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
            const isHovered = isHoveredPolygon(d);
            if (isHovered) return ALT.hovered;
            if (isSelected) return ALT.selected;
            return ALT.base;
          }}
          polygonCapColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.04)";
            // En hover la tapa lleva la bandera (polygonCapMaterial), no este color.
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            if (isSelected) return "rgba(0, 212, 106, 0.35)";
            return "rgba(20, 38, 68, 0.9)";
          }}
          polygonSideColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.01)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            if (isHoveredPolygon(d)) return "rgba(255, 255, 255, 0.35)";
            if (isSelected) return "rgba(0, 212, 106, 0.45)";
            return "rgba(24, 43, 73, 0.5)";
          }}
          polygonStrokeColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.08)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            const isHovered = isHoveredPolygon(d);
            if (isSelected) return "#00D46A";
            if (isHovered) return "#FFFFFF";
            return "#2A4A7F";
          }}
          polygonCapMaterial={(d) => (isHoveredPolygon(d) ? flagMaterial(polygonIso(d)) : undefined)}
          polygonsTransitionDuration={250}
          polygonLabel={getTooltipHtml}
          onPolygonClick={handlePolygonClick}
          onPolygonHover={setHoveredPolygon}
          onGlobeReady={handleGlobeReady}
          htmlElementsData={flagsData}
          htmlLat="lat"
          htmlLng="lng"
          htmlAltitude={flagAltitude}
          htmlElement={renderFlag}
          htmlTransitionDuration={0}
          htmlElementVisibilityModifier={keepLibraryVisibility}
        />
      </div>
    </div>
  );
};

export default AfricaMap;
