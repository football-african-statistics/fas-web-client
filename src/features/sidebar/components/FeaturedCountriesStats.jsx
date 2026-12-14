import { useTranslation } from "react-i18next";
import { formatFeaturedCountryStats } from "../data/featuredCountriesStats";

/**
 * Presentational stats line for a featured country:
 *   16 clubs · Elite One · 5× AFCON
 *
 * `stats` is the read model produced by buildFeaturedCountryStats(), so the
 * component never parses editorial strings or computes football honours.
 */
const FeaturedCountriesStats = ({ stats }) => {
  const { t } = useTranslation();
  if (!stats) return null;

  return <div className="feat-sub">{formatFeaturedCountryStats(stats, t)}</div>;
};

export default FeaturedCountriesStats;