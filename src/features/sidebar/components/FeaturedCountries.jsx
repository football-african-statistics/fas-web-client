import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { useFeaturedCountries } from "../../countries/hooks/useFeaturedCountries";
import { localFeaturedCountries, toFeaturedCountry } from "../data/featuredCountries";
import { buildFeaturedCountryStats } from "../data/featuredCountriesStats";
import FeaturedCountriesStats from "./FeaturedCountriesStats";

/**
 * Featured countries list on the home sidebar. The API supplies the editorial
 * selection/order; the canonical local dataset supplies map identity and a
 * fallback if the backend is unavailable or returns no active rows.
 *
 * Stats are rendered by FeaturedCountriesStats:
 *   16 clubs · Elite One · 5× AFCON
 *
 * `featuredReason` remains an optional editorial override from the admin.
 */
const FeaturedCountries = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const query = useFeaturedCountries({ page: 1, limit: 50, activeOnly: true });

  const apiItems = (query.data?.items ?? [])
    .map((row) => toFeaturedCountry({ ...row, country: row.countryStats ?? row.country }))
    .filter(Boolean)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const countries = apiItems.length ? apiItems : localFeaturedCountries();

  const selectCountry = (country) => {
    if (country) dispatch(setSelectedCountry(country));
  };

  return (
    <div className="sidebar-section">
      <div className="ss-title">{t("home.featuredCountries")}</div>
      {countries.map((item) => {
        const stats = buildFeaturedCountryStats(item);
        return (
          <div
            key={item.iso}
            className="feat-country"
            role="button"
            tabIndex={0}
            onClick={() => selectCountry(item)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectCountry(item);
              }
            }}
          >
            <div className={`feat-flag ${item.flagClass ?? ""}`}>
              {item.flagUrl ? (
                <img src={item.flagUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <span style={{ fontSize: 22, lineHeight: "28px" }}>{item.emoji ?? item.flag}</span>
              )}
            </div>
            <div className="feat-info">
              <div className="feat-name">
                {t(`home.featured.${item.slug}.name`, { defaultValue: item.name })}
              </div>
              <FeaturedCountriesStats stats={stats} />
              {item.featuredReason && (
                <div className="feat-reason">{item.featuredReason}</div>
              )}
            </div>
            <div className="feat-arrow">→</div>
          </div>
        );
      })}
    </div>
  );
};

export default FeaturedCountries;