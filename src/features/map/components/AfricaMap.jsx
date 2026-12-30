import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { AFRICA_COUNTRY_LIST } from "../data/africaCountries";
import { COUNTRY_CENTROIDS, ISLAND_ISOS, flagUrl } from "../data/countryCentroids";
import { flagMaterial } from "../utils/flagMaterials";
import { useAfricaCountries } from "../hooks/useAfricaCountries";
import { isAfricanFeature, isoFromProperties, resolveCountry, isOnVisibleSide, fitAltitude, polygonAltitudeFor, islandShapePath } from "../utils/mapHelpers";
import { nationalityName } from "../../../lib/nationality";
import CountrySearch from "../../sidebar/components/CountrySearch";
import Icon from "../../../components/atoms/Icon";
import AfricaMapFallback from "./AfricaMapFallback";
import MapErrorBoundary from "./MapErrorBoundary";
import { hasWebGL } from "../utils/webgl";
import Globe from "react-globe.gl";

/** slug → ISO, para volar la cámara al país seleccionado desde el sidebar o la búsqueda. */
const ISO_BY_SLUG = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.slug, c.iso]));
const coordsForSlug = (slug) => COUNTRY_CENTROIDS[ISO_BY_SLUG[slug]];

/**
 * Marcador de un estado insular (o de un país sin polígono en el mapa): un punto
 * que se puede pulsar para ir a la página del país. A la escala del continente
 * las islas miden unos píxeles, así que en hover el marcador muestra lo mismo que
 * los demás países: la silueta del país (ampliada) rellena con su bandera y la
 * ficha con clubes, jugadores y divisiones.
 *
 * El renderizador CSS2D reescribe el `transform` del elemento raíz en cada
 * fotograma para colocarlo (ya centrado en el punto), así que la raíz es un
 * contenedor y el resto se coloca de forma absoluta respecto al punto.
 */
const DOT_STYLE = { width: "12px", height: "12px", borderRadius: "50%", border: "2px solid #FFFFFF", background: "#00D46A" };
/* La silueta aparece encima del punto (como una chincheta) y la ficha a un lado:
   el punto no se mueve, para que siga bajo el cursor. */
const SHAPE_STYLE = {
  position: "absolute", left: "50%", bottom: "100%", marginBottom: "6px", transform: "translateX(-50%)",
  pointerEvents: "none", display: "none", filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.7))",
};
const CARD_STYLE = { position: "absolute", top: "50%", transform: "translateY(-50%)", pointerEvents: "none", display: "none", whiteSpace: "nowrap" };
const ISLAND_SHAPE_SIZE = 96;
/* Archipiélagos: se dibujan más grandes para que cada isla tenga un tamaño legible. */
const ISLAND_SHAPE_SIZE_BY_ISO = { CV: 160, KM: 150 };

/** Silueta SVG del país con su bandera entera en cada isla (como la tapa de los demás países). */
const shapeSvg = (iso, shape) => {
  const id = `flag-fill-${iso}`;
  return `<svg width="${shape.width}" height="${shape.height}" viewBox="0 0 ${shape.width} ${shape.height}" style="display:block;max-width:none;overflow:visible">
    <defs><pattern id="${id}" patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width="1" height="1">
      <image href="${flagUrl(iso)}" width="1" height="1" preserveAspectRatio="none" />
    </pattern></defs>
    ${shape.paths.map((d) => `<path d="${d}" fill="url(#${id})" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round" />`).join("")}
  </svg>`;
};

/** Hover sobre un marcador de isla: aparecen su silueta con la bandera y su ficha. */
const highlightMarker = (el, on) => {
  el.querySelectorAll("[data-hover]").forEach((n) => { n.style.display = on ? "block" : "none"; });
};

const createIslandMarker = (country, { label, selected, shape, cardHtml, cardSide, onClick, onHover }) => {
  const root = document.createElement("div");
  root.dataset.iso = country.iso;
  root.style.transition = "opacity .25s ease";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.dataset.iso = country.iso;
  Object.assign(btn.style, {
    pointerEvents: "auto",
    cursor: "pointer",
    padding: "0",
    display: "block",
    boxShadow: selected ? "0 0 0 3px rgba(0,212,106,0.45), 0 2px 6px rgba(0,0,0,0.6)" : "0 2px 6px rgba(0,0,0,0.6)",
    ...DOT_STYLE,
  });
  root.appendChild(btn);

  // Silueta con la bandera; sin geometría, solo la bandera (36×24).
  const shapeEl = document.createElement("div");
  shapeEl.dataset.hover = "shape";
  Object.assign(shapeEl.style, SHAPE_STYLE);
  shapeEl.innerHTML = shape
    ? shapeSvg(country.iso, shape)
    : `<img src="${flagUrl(country.iso)}" alt="" draggable="false" style="display:block;width:36px;height:24px;max-width:none;object-fit:cover;border-radius:3px;border:1px solid rgba(255,255,255,.8)" />`;
  root.appendChild(shapeEl);

  if (cardHtml) {
    const card = document.createElement("div");
    card.dataset.hover = "card";
    // Separada del punto lo suficiente para no tapar la silueta (centrada sobre él).
    const gap = `${Math.max(12, Math.round((shape?.width ?? 0) / 2) + 6)}px`;
    Object.assign(card.style, CARD_STYLE, cardSide === "left" ? { right: `calc(100% + ${gap})` } : { left: `calc(100% + ${gap})` });
    card.innerHTML = cardHtml;
    root.appendChild(card);
  }

  // El propio marcador gestiona su hover: no depende de React.
  btn.addEventListener("mouseenter", () => { highlightMarker(root, true); onHover(country.iso); });
  btn.addEventListener("mouseleave", () => { highlightMarker(root, false); onHover(null); });
  btn.addEventListener("click", (e) => { e.stopPropagation(); onClick(country, e); });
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
/** Al alejarse por encima de este múltiplo de la vista inicial vuelven los códigos ISO. */
const ISO_ZOOM_RATIO = 1.25;
/** Al acercarse por debajo de este múltiplo de la vista inicial se nombran también los países pequeños (y las islas). */
const DEEP_ZOOM_RATIO = 0.55;
/** Área mínima (grados²) del recuadro del país para mostrar su nombre al primer nivel de zoom. */
const MIN_NAMED_AREA = 20;

/** Recuadro (ancho × alto en grados) de una geometría, para decidir si cabe su nombre. */
const geometryBoundingArea = (geometry) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const walk = (coords) => {
    if (typeof coords?.[0] === "number") {
      minX = Math.min(minX, coords[0]); maxX = Math.max(maxX, coords[0]);
      minY = Math.min(minY, coords[1]); maxY = Math.max(maxY, coords[1]);
      return;
    }
    coords?.forEach(walk);
  };
  walk(geometry?.coordinates);
  return Number.isFinite(minX) ? (maxX - minX) * (maxY - minY) : 0;
};
const GLOBE_RADIUS = 100; // radio del globo en unidades de three-globe
const MIN_ALTITUDE = 0.12;
const MAX_ALTITUDE = 2.8;
/** Proporción (ancho/alto) de la caja para la que está pensada INITIAL_POV.altitude. */
const REFERENCE_ASPECT = 1.1; // África (con sus islas) es casi tan ancha como alta
const initialAltitude = (box) => fitAltitude(box, { base: INITIAL_POV.altitude, referenceAspect: REFERENCE_ASPECT, max: MAX_ALTITUDE });

/* Altura (en radios del globo) de los polígonos africanos y de los marcadores. */
const ALT = { base: 0.02, selected: 0.06, hovered: 0.14 };
/** Tonos alternos para que países vecinos se distingan sin depender de las etiquetas. */
const AFRICA_TONES = ["rgba(17, 33, 58, 0.96)", "rgba(21, 41, 72, 0.96)", "rgba(26, 50, 86, 0.96)"];
const africaTone = (key) => {
  let hash = 0;
  for (const ch of String(key ?? "")) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AFRICA_TONES[hash % AFRICA_TONES.length];
};

const FLAG_LIFT = 0.01;
const flagAltitude = (d) => (d.selected ? ALT.selected : ALT.base) + FLAG_LIFT;

/** Si las fronteras no llegan en este tiempo, se muestra el selector de países sin 3D. */
const GEOJSON_TIMEOUT_MS = 15000;

/** Título + buscador de la portada: se ven siempre, cargue o no el globo. */
export const MapHeader = ({ show3dBadge = false }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 z-10">
      <h3 className="text-sm font-black tracking-wider uppercase flex items-center gap-2" style={{ color: "var(--text2)" }}>
        {t("map.selectCountry")}
        {show3dBadge && (
          <span className="inline-flex items-center px-2 py-0.5 bg-[#00D46A]/10 text-[#00D46A] rounded text-[11px] font-bold">
            {t("map.globe3d")}
          </span>
        )}
      </h3>
      <div className="w-full sm:w-72">
        <CountrySearch />
      </div>
    </div>
  );
};

/** Portada sin globo: cabecera con buscador + lista de países (WebGL ausente o error). */
export const AfricaMapWithoutGlobe = () => (
  <div className="relative w-full h-full flex flex-col p-3 sm:p-6" style={{ background: "var(--bg)" }}>
    <MapHeader />
    <AfricaMapFallback />
  </div>
);

/** Móvil/táctil: el primer toque muestra la ficha del país y un segundo toque o el botón navega. */
const isCoarsePointer = () => {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
  if (coarse) return true;
  const fine = window.matchMedia?.("(any-pointer: fine)")?.matches;
  return !fine && (navigator.maxTouchPoints ?? 0) > 0;
};

const AfricaMap = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  // Nombre del país en el idioma de la web ("Lesotho" → "Lesoto"); si no, el del dataset.
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const nameOf = useCallback((iso, fallback) => nationalityName(iso, lang) || fallback, [lang]);
  const selectedCountry = useSelector((state) => state.country.selectedCountry);
  const searchTerm = useSelector((state) => state.country.searchTerm);

  // Datos de país (API continentMap con fallback a los 54 locales), por ISO.
  const { byIso } = useAfricaCountries();

  const [countriesGeoJson, setCountriesGeoJson] = useState({ features: [] });
  // Sin WebGL el globo no puede dibujarse: se pasa directamente al selector de países.
  const [webglOk] = useState(hasWebGL);
  // "loading" | "ready" | "error" (fronteras no disponibles o fuera de tiempo).
  const [geoStatus, setGeoStatus] = useState(webglOk ? "loading" : "error");
  // País bajo el ratón (polígono o marcador de isla), por ISO.
  const [hoveredIso, setHoveredIso] = useState(null);
  // Marcadores creados por el globo (para mostrarlos u ocultarlos según la cámara).
  // Es un conjunto y no un índice por país: en desarrollo (StrictMode) el globo se
  // monta dos veces y puede haber más de un elemento por isla.
  const markerElsRef = useRef(new Set());
  // Etiquetas HTML (CSS2D) de los países: se colocan y evitan solapamientos.
  const labelElsRef = useRef(new Set());
  const hoveredIsoRef = useRef(null);
  const selectedIsoRef = useRef(null);
  const collisionRafRef = useRef(0);
  // ¿Está el ratón sobre un marcador de isla? (su ficha sustituye a la del globo)
  const markerHoverRef = useRef(false);
  // En táctil no hay hover: el primer toque previsualiza el país y el segundo navega.
  const touchModeRef = useRef(isCoarsePointer());
  const previewRef = useRef(null);
  const [previewCountry, setPreviewCountry] = useState(null);
  // Altitud actual de la cámara (cuantizada para no re-renderizar en cada fotograma).
  const [zoomAltitude, setZoomAltitude] = useState(null);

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

  // Cargar el GeoJSON mundial (fronteras de todos los países, incluidos los 54 africanos
  // con sus islas). Se genera con `node scripts/map/1-geojson.mjs`.
  // Si falla o tarda demasiado, la portada muestra el selector de países (nunca un
  // spinner infinito).
  useEffect(() => {
    if (!webglOk) return undefined;
    const ctrl = new AbortController();
    let unmounted = false;
    const timer = setTimeout(() => ctrl.abort(), GEOJSON_TIMEOUT_MS);
    fetch(`${import.meta.env.BASE_URL}geo/countries.geojson`, { signal: ctrl.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data?.features) || !data.features.length) throw new Error("GeoJSON without features");
        setCountriesGeoJson(data);
        setGeoStatus("ready");
      })
      .catch((err) => {
        if (unmounted) return; // la portada se cerró antes de terminar la carga
        console.error("Error loading GeoJSON, showing the country list instead:", err);
        setGeoStatus("error");
      })
      .finally(() => clearTimeout(timer));
    return () => { unmounted = true; clearTimeout(timer); ctrl.abort(); };
  }, [webglOk]);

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

  const handleZoom = useCallback((pov) => {
    if (typeof pov?.altitude !== "number") return;
    const quantized = Math.round(pov.altitude * 20) / 20;
    setZoomAltitude((prev) => (prev === quantized ? prev : quantized));
  }, []);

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

  const clearPreview = useCallback(() => {
    previewRef.current = null;
    setPreviewCountry(null);
  }, []);

  // En escritorio el clic navega directamente. En táctil, el primer toque muestra
  // la ficha del país para que se vea cuál es; un segundo toque (o el botón) navega.
  const selectCountry = useCallback((country, event) => {
    if (!country) return;
    const touch = touchModeRef.current || event?.pointerType === "touch";
    if (!touch) {
      clearPreview();
      openCountry(country);
      return;
    }
    if (previewRef.current?.iso === country.iso) {
      openCountry(country);
      return;
    }
    previewRef.current = country;
    setPreviewCountry(country);
    setHoveredIso(null);
    markerElsRef.current.forEach((el) => highlightMarker(el, false));
    dispatch(setSelectedCountry(country));
  }, [clearPreview, dispatch, openCountry]);

  const handlePolygonClick = (polygon, event) => {
    const country = resolveCountry(polygon.properties, byIso);
    if (country) selectCountry(country, event);
  };

  // Países con polígono en el GeoJSON: su bandera se pinta sobre el polígono en hover.
  const polygonIsos = useMemo(
    () => new Set(countriesGeoJson.features.map((f) => resolveCountry(f.properties, byIso)?.iso).filter(Boolean)),
    [countriesGeoJson, byIso],
  );

  // Ficha del país (tooltip de los polígonos y de los marcadores de isla): bandera +
  // nombre + clubs / jugadores / divisiones. Fondo sólido (sin transparencias) para
  // que se lea bien sobre el globo y las banderas.
  const countryCardHtml = useCallback((country) => {
    const row = (label, value, color) => `
      <div style="display: flex; justify-content: space-between; gap: 20px;">
        <span style="color: #FFFFFF; font-weight: 700;">${label}</span>
        <span style="font-weight: 800; color: ${color || "#FFFFFF"};">${value ?? "N/D"}</span>
      </div>
    `;
    return `
      <div style="min-width: 200px; background: #0C1625; border: 1px solid #2A4A7F; border-radius: 12px; padding: 12px; color: #FFFFFF; font-family: sans-serif; box-shadow: 0 12px 30px rgba(0,0,0,0.7);">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
          <img src="${flagUrl(country.iso)}" alt="" style="width: 36px; height: 24px; max-width: none; object-fit: cover; border-radius: 3px; box-shadow: 0 1px 3px rgba(0,0,0,0.5);" />
          <div>
            <div style="font-weight: 800; font-size: 14px;">${nameOf(country.iso, country.name)}</div>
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
  }, [t, nameOf]);

  // Silueta ampliada de cada isla (para su marcador), a partir de su polígono.
  const islandShapes = useMemo(() => {
    const shapes = {};
    for (const f of countriesGeoJson.features) {
      const iso = isAfricanFeature(f.properties) ? resolveCountry(f.properties, byIso)?.iso : null;
      if (iso && ISLAND_ISOS.has(iso)) shapes[iso] = islandShapePath(f.geometry, ISLAND_SHAPE_SIZE_BY_ISO[iso] ?? ISLAND_SHAPE_SIZE, iso);
    }
    return shapes;
  }, [countriesGeoJson, byIso]);

  // Tamaño aproximado de cada país (para no llenar de nombres los países pequeños).
  const featureAreas = useMemo(() => {
    const areas = {};
    for (const f of countriesGeoJson.features) {
      const iso = resolveCountry(f.properties, byIso)?.iso;
      if (iso && COUNTRY_CENTROIDS[iso]) areas[iso] = geometryBoundingArea(f.geometry);
    }
    return areas;
  }, [countriesGeoJson, byIso]);

  // Etiquetas sobre el mapa: en la vista inicial ya se muestran los nombres
  // completos de los países con espacio suficiente (ISO en los pequeños); al
  // acercarse se nombran todos y al alejarse mucho vuelven solo los códigos ISO.
  const baseAltitude = initialAltitude(dimensions);
  const zoomRatio = zoomAltitude == null ? 1 : zoomAltitude / baseAltitude;
  const labelDetail = zoomRatio > ISO_ZOOM_RATIO ? 0 : zoomRatio <= DEEP_ZOOM_RATIO ? 2 : 1;
  const countryLabels = useMemo(
    () => AFRICA_COUNTRY_LIST
      .filter((c) => COUNTRY_CENTROIDS[c.iso])
      .map((c) => {
        const island = ISLAND_ISOS.has(c.iso);
        const area = featureAreas[c.iso];
        // Si aún no se conoce el área (geometría vacía), se asume país grande.
        const showName = labelDetail === 2 || (labelDetail === 1 && !island && (!(area > 0) || area >= MIN_NAMED_AREA));
        return {
          kind: "label",
          iso: c.iso,
          label: showName ? nameOf(c.iso, c.name) : c.iso,
          detailed: showName,
          island,
          area: area > 0 ? area : 1000,
          ...COUNTRY_CENTROIDS[c.iso],
        };
      }),
    [labelDetail, featureAreas, nameOf],
  );

  // Marcadores (punto → silueta con bandera + ficha en hover) para las islas y los
  // países sin polígono.
  const flagsData = useMemo(
    () => AFRICA_COUNTRY_LIST
      .filter((c) => COUNTRY_CENTROIDS[c.iso] && (ISLAND_ISOS.has(c.iso) || !polygonIsos.has(c.iso)))
      .map((c) => ({
        kind: "flag",
        country: byIso[c.iso] || c,
        ...COUNTRY_CENTROIDS[c.iso],
        selected: c.slug === selectedKey,
        shape: islandShapes[c.iso] ?? null,
      })),
    [byIso, selectedKey, polygonIsos, islandShapes],
  );

  // Una sola capa HTML (CSS2D) para banderas/marcadores y etiquetas de país.
  const htmlData = useMemo(() => [...countryLabels, ...flagsData], [countryLabels, flagsData]);

  // País bajo el ratón: se eleva sobre el resto y su bandera cubre todo el país.
  const polygonIso = (d) => resolveCountry(d.properties, byIso)?.iso ?? null;
  const isHoveredPolygon = (d) => hoveredIso !== null && isAfricanFeature(d.properties) && polygonIso(d) === hoveredIso;
  const handlePolygonHover = (polygon) => setHoveredIso(polygon ? polygonIso(polygon) : null);

  // Crea el marcador y lo registra; nace visible u oculto según la cámara actual.
  const renderFlag = useCallback((d) => {
    const el = createIslandMarker(d.country, {
      label: nameOf(d.country.iso, d.country.name),
      selected: d.selected,
      shape: d.shape,
      cardHtml: countryCardHtml(d.country),
      // La ficha va hacia el interior del continente (no se sale de la caja).
      cardSide: d.lng > 20 ? "left" : "right",
      onClick: selectCountry,
      onHover: (iso) => { markerHoverRef.current = Boolean(iso); setHoveredIso(iso); },
    });
    markerElsRef.current.add(el);
    setFlagVisibility(el, isOnVisibleSide(globeRef.current?.pointOfView?.(), d));
    return el;
  }, [selectCountry, nameOf, countryCardHtml]);

  // Etiqueta HTML del país (CSS2D): tamaño constante y texto localizado, con
  // nombres largos en varias líneas. El color y la prioridad los pone el efecto
  // de estado activo y el layout anti-solapamiento.
  const renderCountryLabel = useCallback((d) => {
    const el = document.createElement("div");
    el.className = `country-label${d.detailed ? " country-label--detailed" : ""}${d.island ? " country-label--island" : ""}`;
    el.dataset.iso = d.iso;
    el.dataset.detailed = d.detailed ? "1" : "0";
    el.dataset.island = d.island ? "1" : "0";
    el.dataset.area = String(Math.round(d.area));
    if (d.iso === hoveredIsoRef.current) el.classList.add("country-label--hovered");
    if (d.iso === selectedIsoRef.current) el.classList.add("country-label--selected");
    el.style.pointerEvents = "none";
    const text = document.createElement("span");
    text.className = "country-label__text";
    text.textContent = d.label;
    el.appendChild(text);
    const visible = isOnVisibleSide(globeRef.current?.pointOfView?.(), COUNTRY_CENTROIDS[d.iso]);
    el.style.opacity = visible ? "1" : "0";
    el.dataset.side = visible ? "1" : "0";
    labelElsRef.current.add(el);
    return el;
  }, []);

  const renderHtmlElement = useCallback(
    (d) => (d.kind === "label" ? renderCountryLabel(d) : renderFlag(d)),
    [renderCountryLabel, renderFlag],
  );

  // Coloca las etiquetas evitando que se pisen: prioridad para la activa (hover /
  // seleccionada), luego nombres completos (países más grandes primero) y por
  // último los códigos ISO. Las que se solapan o salen de la caja se ocultan;
  // el tooltip y la ficha siguen disponibles para cualquier país.
  const collideLabels = useCallback(() => {
    const box = globeBoxRef.current;
    if (!box) return;
    const bounds = box.getBoundingClientRect();
    const hovered = hoveredIsoRef.current;
    const selected = selectedIsoRef.current;
    const items = [];
    labelElsRef.current.forEach((el) => {
      if (el.dataset.attached && !el.isConnected) { labelElsRef.current.delete(el); return; }
      const text = el.firstElementChild;
      if (!text) return;
      // Mide siempre desde el centro del país (sin el desplazamiento anterior).
      const baseY = el.dataset.island === "1" ? 14 : 0;
      text.style.transform = `translate(0px, ${baseY}px)`;
      if (el.dataset.side === "0") { el.style.visibility = "hidden"; return; }
      const rect = text.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const iso = el.dataset.iso;
      const detailed = el.dataset.detailed === "1";
      let priority = detailed ? 10 : 0;
      const active = iso === selected || iso === hovered;
      if (iso === selected) priority += 50;
      if (iso === hovered) priority += 100;
      items.push({ el, text, rect, iso, priority, active, detailed, baseY, area: Number(el.dataset.area) || 0 });
    });
    items.sort((a, b) => b.priority - a.priority || b.area - a.area || a.iso.localeCompare(b.iso));
    // Desplazamientos en espiral (px) para colocar nombres cercanos sin taparse.
    const nameOffsets = [
      [0, 0], [0, -13], [0, 13], [14, 0], [-14, 0], [0, -24], [0, 24],
      [24, 0], [-24, 0], [16, -12], [-16, -12], [16, 12], [-16, 12],
      [0, -34], [0, 34], [34, 0], [-34, 0],
    ];
    const codeOffsets = [[0, 0], [5, 0], [-5, 0], [0, -6], [0, 6]];
    const placed = [];
    const pad = 3;
    for (const item of items) {
      const candidates = item.active ? [[0, 0]] : item.detailed ? nameOffsets : codeOffsets;
      let choice = null;
      for (const [dx, dy] of candidates) {
        const r = {
          left: item.rect.left + dx, right: item.rect.right + dx,
          top: item.rect.top + dy, bottom: item.rect.bottom + dy,
        };
        const inBox = r.right > bounds.left && r.left < bounds.right && r.bottom > bounds.top && r.top < bounds.bottom;
        if (!inBox) continue;
        const overlaps = placed.some((p) => !(
          r.right + pad < p.left || r.left - pad > p.right || r.bottom + pad < p.top || r.top - pad > p.bottom
        ));
        if (!overlaps) { choice = { dx, dy, r }; break; }
      }
      if (!choice) {
        item.el.style.visibility = "hidden";
        item.text.style.transform = `translate(0px, ${item.baseY}px)`;
      } else {
        item.el.style.visibility = "visible";
        item.text.style.transform = `translate(${choice.dx}px, ${item.baseY + choice.dy}px)`;
        placed.push(choice.r);
      }
    }
  }, []);

  const scheduleCollision = useCallback(() => {
    cancelAnimationFrame(collisionRafRef.current);
    collisionRafRef.current = requestAnimationFrame(() => collideLabels());
  }, [collideLabels]);

  // Colorea la etiqueta activa (hover / seleccionada) y reordena el layout.
  useEffect(() => {
    hoveredIsoRef.current = hoveredIso;
    selectedIsoRef.current = selectedKey ? ISO_BY_SLUG[selectedKey] : null;
    labelElsRef.current.forEach((el) => {
      const iso = el.dataset.iso;
      el.classList.toggle("country-label--hovered", Boolean(hoveredIso) && iso === hoveredIso);
      el.classList.toggle("country-label--selected", Boolean(selectedIsoRef.current) && iso === selectedIsoRef.current);
    });
    scheduleCollision();
  }, [hoveredIso, selectedKey, labelDetail, scheduleCollision]);

  // En cada fotograma en que cambia la cámara (arrastre, zoom o vuelo animado),
  // muestra solo los marcadores/etiquetas de la cara visible del globo y revisa
  // los solapamientos de las etiquetas.
  useEffect(() => {
    if (!countriesGeoJson.features.length) return undefined;
    let lastKey = "";
    let lastCollision = 0;
    let frame;
    const tick = () => {
      const pov = globeRef.current?.pointOfView?.();
      const markers = markerElsRef.current;
      const labels = labelElsRef.current;
      if (pov) {
        const key = `${pov.lat.toFixed(2)}|${pov.lng.toFixed(2)}|${pov.altitude.toFixed(3)}|${markers.size}|${labels.size}`;
        if (key !== lastKey) {
          lastKey = key;
          markers.forEach((el) => {
            // Descarta los marcadores que el globo ya quitó del DOM.
            if (el.dataset.attached && !el.isConnected) { markers.delete(el); return; }
            if (el.isConnected) el.dataset.attached = "true";
            setFlagVisibility(el, isOnVisibleSide(pov, COUNTRY_CENTROIDS[el.dataset.iso]));
          });
          labels.forEach((el) => {
            if (el.dataset.attached && !el.isConnected) { labels.delete(el); return; }
            if (el.isConnected) el.dataset.attached = "true";
            const visible = isOnVisibleSide(pov, COUNTRY_CENTROIDS[el.dataset.iso]);
            el.dataset.side = visible ? "1" : "0";
            el.style.opacity = visible ? "1" : "0";
          });
          const now = performance.now();
          if (now - lastCollision > 90) {
            lastCollision = now;
            collideLabels();
          }
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(collisionRafRef.current);
    };
  }, [countriesGeoJson, collideLabels]);

  // Tooltip: bandera + nombre + clubs / jugadores / divisiones. Fondo sólido (sin
  // transparencias) para que se lea bien sobre el globo y las banderas.
  const getTooltipHtml = (polygon) => {
    // En táctil no hay hover: el primer toque muestra la ficha fija de abajo y
    // mostrar además el tooltip del globo duplicaría el diálogo y lo taparía.
    if (touchModeRef.current) return "";
    // Con el ratón sobre un marcador de isla, la ficha la muestra el marcador (el
    // globo también detecta la isla bajo el punto y la duplicaría).
    if (markerHoverRef.current) return "";
    const isAfrica = isAfricanFeature(polygon.properties);
    const rawName = polygon.properties.NAME || polygon.properties.name || "";
    const rawIso = isoFromProperties(polygon.properties);
    const bareName = rawIso ? nameOf(rawIso, rawName) : rawName;
    const country = resolveCountry(polygon.properties, byIso);

    if (!isAfrica || !country) {
      return `
        <div style="background: #0C1625; border: 1px solid #2A4A7F; padding: 6px 10px; color: #FFFFFF; font-family: sans-serif; font-size: 11px; border-radius: 6px;">
          ${bareName}
        </div>
      `;
    }
    return countryCardHtml(country);
  };

  if (geoStatus === "error") return <AfricaMapWithoutGlobe />;

  if (geoStatus === "loading") {
    return (
      <div className="relative w-full h-full flex flex-col p-3 sm:p-6" style={{ background: "var(--bg)" }}>
        <MapHeader />
        <div className="flex-1 flex flex-col items-center justify-center min-h-[400px]" style={{ color: "var(--text3)" }}>
          <div className="flex flex-col items-center space-y-4">
            <div className="w-10 h-10 border-4 border-[#00D46A]/20 border-t-[#00D46A] rounded-full animate-spin"></div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--text2)" }}>{t("map.loading")}</span>
          </div>
        </div>
      </div>
    );
  }

  const polygonSlug = (d) => resolveCountry(d.properties, byIso)?.slug;
  // Altura propia de un país africano (por ISO): hover > seleccionado > base.
  const altitudeOfIso = (iso) => {
    // Las islas apenas se elevan: con una base de pocos píxeles, una columna alta
    // solo deja ver sus paredes (rayas). Su silueta la muestra el marcador.
    if (iso && iso === hoveredIso) return ISLAND_ISOS.has(iso) ? ALT.selected : ALT.hovered;
    if (iso && selectedKey && byIso[iso]?.slug === selectedKey) return ALT.selected;
    return ALT.base;
  };

  return (
    <div className="relative w-full h-full flex flex-col p-3 sm:p-6" style={{ background: "var(--bg)" }}>
      <MapHeader show3dBadge />

      {/* Globo 3D; si falla al dibujarse (WebGL), la lista de países ocupa su lugar */}
      <MapErrorBoundary fallback={<AfricaMapFallback />}>
      <div
        ref={globeBoxRef}
        className={`africa-globe flex-1 flex items-center justify-center overflow-hidden rounded-xl relative${previewCountry ? " has-preview" : ""}`}
        style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}
        onPointerLeave={() => {
          if (touchModeRef.current) return;
          setHoveredIso(null);
          markerHoverRef.current = false;
          markerElsRef.current.forEach((el) => highlightMarker(el, false));
        }}
      >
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
            const iso = polygonIso(d);
            // Lesoto, Eswatini y Gambia quedan siempre por encima de su vecino.
            return iso ? polygonAltitudeFor(iso, altitudeOfIso) : ALT.base;
          }}
          polygonCapColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.04)";
            // En hover la tapa lleva la bandera (polygonCapMaterial), no este color.
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            if (isSelected) return "rgba(0, 212, 106, 0.35)";
            return africaTone(polygonIso(d) || d.properties?.NAME || "");
          }}
          polygonSideColor={(d) => {
            if (!isAfricanFeature(d.properties)) return "rgba(255, 255, 255, 0.01)";
            const isSelected = selectedKey && polygonSlug(d) === selectedKey;
            if (isHoveredPolygon(d) && !ISLAND_ISOS.has(polygonIso(d))) return "rgba(255, 255, 255, 0.35)";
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
          onPolygonHover={handlePolygonHover}
          onGlobeReady={handleGlobeReady}
          onZoom={handleZoom}
          htmlElementsData={htmlData}
          htmlLat="lat"
          htmlLng="lng"
          htmlAltitude={(d) => (d.kind === "label" ? altitudeOfIso(d.iso) + 0.016 : flagAltitude(d))}
          htmlElement={renderHtmlElement}
          htmlTransitionDuration={0}
          htmlElementVisibilityModifier={keepLibraryVisibility}
        />
        {previewCountry && (
          <div
            role="dialog"
            aria-label={nameOf(previewCountry.iso, previewCountry.name)}
            style={{
              position: "absolute", left: 10, right: 10, bottom: 10, zIndex: 1001,
              maxWidth: 380, margin: "0 auto", background: "var(--card)",
              border: "1px solid var(--border2, var(--border))", borderRadius: 12,
              padding: "12px 14px", boxShadow: "0 12px 30px rgba(0,0,0,.55)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src={flagUrl(previewCountry.iso)} alt="" style={{ width: 42, height: 28, objectFit: "cover", borderRadius: 3, border: "1px solid var(--border)", flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>{nameOf(previewCountry.iso, previewCountry.name)}</div>
                <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", fontWeight: 700 }}>{previewCountry.iso}</div>
              </div>
              <button
                type="button"
                aria-label={t("common.close", "Close")}
                onClick={clearPreview}
                style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "var(--card2)", color: "var(--text2)", cursor: "pointer" }}
              >
                <Icon name="x" size={14} />
              </button>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8, fontSize: 12, color: "var(--text2)" }}>
              <span>{t("map.clubs", "CLUBS")}: <strong style={{ color: "var(--text)" }}>{previewCountry.clubs ?? 0}</strong></span>
              <span>{t("map.players", "PLAYERS")}: <strong style={{ color: "var(--text)" }}>{previewCountry.players ?? 0}</strong></span>
              <span>{t("map.divisions", "DIVISIONS")}: <strong style={{ color: "var(--green)" }}>{previewCountry.divisions ?? 0}</strong></span>
            </div>
            <button
              type="button"
              className="dash-btn dash-btn-g"
              style={{ width: "100%", marginTop: 10, fontSize: 13 }}
              onClick={() => openCountry(previewCountry)}
            >
              {t("map.viewCountry", "View country")}
            </button>
          </div>
        )}
      </div>
      </MapErrorBoundary>
    </div>
  );
};

export default AfricaMap;
