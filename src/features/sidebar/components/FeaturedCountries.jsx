import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { africaMapData } from "../../map/data/africaMapData";

const featured = [
  { id: "cameroon", flagClass: "flag-cm", emoji: "🇨🇲" },
  { id: "nigeria", flagClass: "flag-ng", emoji: "🇳🇬" },
  { id: "egypt", flagClass: "flag-eg", emoji: "🇪🇬" },
  { id: "senegal", flagClass: "flag-sn", emoji: "🇸🇳" },
  { id: "ghana", flagClass: "flag-gh", emoji: "🇬🇭" },
  { id: "south-africa", flagClass: "flag-za", emoji: "🇿🇦" },
];

/** Featured countries list on the home sidebar. Clicking selects the country
 *  (drives the globe via Redux). */
const FeaturedCountries = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  return (
    <div className="sidebar-section">
      <div className="ss-title">{t("home.featuredCountries")}</div>
      {featured.map((item) => {
        const data = africaMapData.countries[item.id];
        return (
          <div
            key={item.id}
            className="feat-country"
            role="button"
            tabIndex={0}
            onClick={() => data && dispatch(setSelectedCountry(data))}
          >
            <div className={`feat-flag ${item.flagClass}`} />
            <div className="feat-info">
              <div className="feat-name">{item.emoji} {t(`home.featured.${item.id}.name`)}</div>
              <div className="feat-sub">{t(`home.featured.${item.id}.sub`)}</div>
            </div>
            <div className="feat-arrow">→</div>
          </div>
        );
      })}
    </div>
  );
};

export default FeaturedCountries;
