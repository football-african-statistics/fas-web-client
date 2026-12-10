import { useMemo } from "react";
import { academyLogoUrl } from "../data/academyLogos";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { AGE_GROUPS, GENDERS, genderOf, sortName } from "../data/academies";
import { useAcademies } from "../hooks/useAcademies";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { CountryPicker, PendingCountry } from "../../country/components/CountryBrowse";
import { useUrlParams } from "../../../lib/useUrlParams";

const ACADEMY_FILTERS = { letter: "", q: "", gender: "", age: "" };
const initialOf = (a) => sortName(a).charAt(0).toUpperCase();

/**
 * Directorio de academias reales por país (`/academies`). Datos de Wikipedia
 * (data/academies.json) mientras la API no tenga academias. Filtros: inicial,
 * búsqueda, país (`?country=`, los 54 países: sin academias → pendiente) y
 * sexo (masculina, femenina, mixta o sin especificar en la fuente). En mosaico de
 * logos (o escudo de la federación), con sede, categorías y liga en el texto emergente.
 */
const AcademiesPage = () => {
  const { t } = useTranslation();
  const { data: academies } = useAcademies();
  // Filtros en la URL: se conservan al volver de la ficha de una academia.
  const [{ letter, q, gender, age }, update] = useUrlParams(ACADEMY_FILTERS);
  const [iso, setIso] = useCountryFilter();

  const academyCounts = useMemo(
    () => academies.reduce((acc, a) => { acc[a.iso] = (acc[a.iso] ?? 0) + 1; return acc; }, {}),
    [academies],
  );
  const sorted = [...academies].sort((a, b) => sortName(a).localeCompare(sortName(b)));
  const letters = [...new Set(sorted.map(initialOf))];
  const term = q.trim().toLowerCase();
  const rows = sorted.filter((a) =>
    (!letter || initialOf(a) === letter)
    && (!iso || a.iso === iso)
    && (!gender || genderOf(a) === gender)
    && (!age || a.ageGroups.includes(Number(age)))
    && (!term || [a.name, a.city, AFRICA_COUNTRIES[a.iso]?.name].some((v) => v && v.toLowerCase().includes(term))));

  const pill = (active) => ({
    background: active ? "var(--green-fill)" : "var(--card)",
    color: active ? "#000" : "var(--text2)",
    border: active ? "none" : "1px solid var(--border)",
    padding: "5px 13px", borderRadius: 6, fontSize: "var(--fs-sm)", fontWeight: active ? 800 : 700, cursor: "pointer",
  });

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("pages.academies.dirEyebrow", "Youth development")}
        title={t("pages.academies.title")}
        subtitle={t("pages.academies.dirSubReal", { count: academies.length, countries: Object.keys(academyCounts).length, defaultValue: "{{count}} academies in {{countries}} countries · Browse by country, gender or name" })}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 14 }}>
          <button type="button" style={pill(!letter)} onClick={() => update({ letter: "" })}>{t("pages.academies.all", "All")}</button>
          {letters.map((l) => (
            <button type="button" key={l} style={pill(letter === l)} onClick={() => update({ letter: l })}>{l}</button>
          ))}
        </div>
      </PageHero>

      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <input className="dash-input" style={{ maxWidth: 260 }} aria-label="Search academies" placeholder={t("pages.academies.search", "Search by name, city or country…")} value={q} onChange={(e) => update({ q: e.target.value })} />
          <CountryPicker value={iso} onChange={setIso} counts={academyCounts} />
          <select className="dash-select" style={{ maxWidth: 200 }} aria-label="Gender" value={gender} onChange={(e) => update({ gender: e.target.value })}>
            <option value="">{t("pages.academies.allGenders", "All genders")}</option>
            {GENDERS.map((g) => <option key={g} value={g}>{t(`pages.academies.gender.${g}`)}</option>)}
          </select>
          <select className="dash-select" style={{ maxWidth: 180 }} aria-label="Age group" value={age} onChange={(e) => update({ age: e.target.value })}>
            <option value="">{t("pages.academies.allAgeGroups", "All age groups")}</option>
            {AGE_GROUPS.map((n) => <option key={n} value={n}>U{n}</option>)}
          </select>
          <span className="mn" style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{t("pages.academies.resultCount", { count: rows.length, defaultValue: "{{count}} academies" })}</span>
          {(letter || q || gender || age) && (
            <button type="button" className="dash-btn dash-btn-o" onClick={() => update({ letter: "", q: "", gender: "", age: "" })}>{t("pages.academies.clearFilters", "Clear filters")}</button>
          )}
        </div>

        {rows.length === 0 && (iso && !academyCounts[iso]
          ? <PendingCountry iso={iso} what={t("browse.academiesWhat", "registered academies")} />
          : <div className="dash-empty">{t("pages.academies.noResults", "No academies match these filters.")}</div>)}

        <CrestGrid>
          {rows.map((a) => (
            <CrestTile
              key={a.id}
              to={`/academies/${a.id}`}
              src={a.logoUrl || academyLogoUrl(a.localId || a.id, a.iso)}
              name={a.name}
              caption={a.founded ?? a.city ?? null}
              title={[
                a.name,
                [a.city, AFRICA_COUNTRIES[a.iso]?.name].filter(Boolean).join(", "),
                t(`pages.academies.gender.${genderOf(a)}`),
                a.ageGroups.length ? a.ageGroups.map((n) => `U${n}`).join(" ") : null,
                a.club?.leagueName ?? a.leagues[0] ?? null,
              ].filter(Boolean).join(" · ")}
            />
          ))}
        </CrestGrid>
      </div>
    </div>
  );
};

export default AcademiesPage;
