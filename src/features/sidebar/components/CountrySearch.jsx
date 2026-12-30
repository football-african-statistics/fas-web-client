import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { setSearchTerm, setSelectedCountry } from "../../../app/slices/countrySlice";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { flagUrl } from "../../map/data/countryCentroids";
import { nationalityName } from "../../../lib/nationality";

const fold = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Buscador de países del mapa: al enfocar o escribir muestra un desplegable con
 * bandera + nombre localizado. Al elegir uno navega a su ficha y lo deja
 * seleccionado en el mapa (si el mapa siguiera montado).
 */
const CountrySearch = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const [localSearch, setLocalSearch] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const countries = useMemo(
    () => AFRICA_COUNTRY_LIST
      .map((c) => ({ ...c, label: nationalityName(c.iso, lang) || c.name }))
      .sort((a, b) => a.label.localeCompare(b.label, lang)),
    [lang],
  );
  const query = fold(localSearch.trim());
  const matches = useMemo(() => (
    query
      ? countries.filter((c) => [c.label, c.name, c.slug, c.iso].some((v) => fold(v).includes(query)))
      : countries
  ), [countries, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (country) => {
    setLocalSearch(country.label);
    setOpen(false);
    dispatch(setSearchTerm(""));
    dispatch(setSelectedCountry(country));
    navigate(`/country/${country.slug}`);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Enter" && open && matches.length) {
      event.preventDefault();
      choose(matches[0]);
    }
  };

  return (
    <div className="relative w-full" ref={boxRef}>
      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--text3)" }}>
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.5}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="country-search-list"
        aria-autocomplete="list"
        aria-label={t("home.searchCountry")}
        placeholder={t("home.searchCountry")}
        value={localSearch}
        onChange={(event) => {
          const value = event.target.value;
          setLocalSearch(value);
          setOpen(true);
          dispatch(setSearchTerm(value));
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        className="country-search-input w-full pl-9 pr-4 py-1.5 rounded-lg text-xs focus:outline-none focus:border-[#00D46A]/40 focus:ring-1 focus:ring-[#00D46A]/20 transition-all duration-200"
      />
      {open && (
        <div className="country-search-list">
          <div className="country-search-head">
            {query ? t("map.searchResults", { count: matches.length, defaultValue: "Matches: {{count}}" }) : t("map.allCountries", "All countries")}
          </div>
          {matches.length === 0 ? (
            <div className="country-search-empty">{t("map.fallbackNone", "No country matches your search.")}</div>
          ) : (
            <ul id="country-search-list" role="listbox" className="country-search-ul">
              {matches.map((country) => (
                <li key={country.iso} role="none">
                  <button
                    type="button"
                    role="option"
                    aria-selected="false"
                    className="country-search-option"
                    onClick={() => choose(country)}
                  >
                    <img src={flagUrl(country.iso)} alt="" />
                    <span>{country.label}</span>
                    <small>{country.iso}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default CountrySearch;
