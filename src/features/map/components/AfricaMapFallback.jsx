import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { AFRICA_COUNTRY_LIST } from "../data/africaCountries";
import { flagUrl } from "../data/countryCentroids";
import { nationalityName } from "../../../lib/nationality";

/** Texto sin tildes y en minúscula, para buscar "camerun" y encontrar "Camerún". */
const fold = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Selector de países sin 3D: sustituye al globo cuando el navegador no tiene WebGL,
 * el globo falla o no se pudieron cargar las fronteras. Lista los 54 países (con
 * bandera y nombre en el idioma de la web) filtrados por el buscador de la
 * cabecera; cada uno abre la página del país, como un clic en el globo.
 */
const AfricaMapFallback = () => {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const searchTerm = fold(useSelector((state) => state.country.searchTerm));

  const countries = AFRICA_COUNTRY_LIST
    .map((c) => ({ ...c, label: nationalityName(c.iso, lang) || c.name }))
    .sort((a, b) => a.label.localeCompare(b.label, lang))
    .filter((c) => !searchTerm || [c.label, c.name, c.slug, c.iso].some((s) => fold(s).includes(searchTerm)));

  return (
    <div className="map-fallback">
      <p className="map-fallback-note" role="status">
        {t("map.fallbackNote", "The 3D map isn't available in this browser. Choose a country from the list or search for it above.")}
      </p>
      {countries.length ? (
        <ul className="map-fallback-grid">
          {countries.map((c) => (
            <li key={c.iso}>
              <Link to={`/country/${c.slug}`} className="map-fallback-item" onClick={() => dispatch(setSelectedCountry(c))}>
                <img src={flagUrl(c.iso)} alt="" loading="lazy" />
                <span>{c.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dash-empty">{t("map.fallbackNone", "No country matches your search.")}</div>
      )}
    </div>
  );
};

export default AfricaMapFallback;
