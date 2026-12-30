import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import { africaMapData } from "../../map/data/africaMapData";
import StatsCard from "./StatsCard";
import FeaturedCountries from "./FeaturedCountries";
import LiveCompetitions from "./LiveCompetitions";
import { useCurrentSeason } from "../../stats/hooks/useStats";
import Icon from "../../../components/atoms/Icon";

/** Home page sidebar (mockup .map-sidebar). */
const Sidebar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { season } = useCurrentSeason();

  const exploreCameroon = () => {
    const data = africaMapData.countries.cameroon;
    if (data) dispatch(setSelectedCountry(data));
    navigate("/country");
  };

  return (
    <aside className="map-sidebar">
      <div className="platform-hero sidebar-section">
        <div className="ph-badge">{season ? `${t("home.liveLabel", "Live")} · ${season.name}` : t("home.badge")}</div>
        <div className="ph-title">
          Football<br />
          <span className="g">African</span><br />
          <span className="gold">Statistics</span>
        </div>
        <div className="ph-sub">
          {t("home.heroSub")}
        </div>
        <StatsCard />
        <button className="btn-explore" onClick={exploreCameroon}>
          <Icon name="globe" size={15} /> {t("home.exploreFeatured")} <Icon name="arrow-right" size={15} />
        </button>
      </div>

      <FeaturedCountries />
      <LiveCompetitions />
    </aside>
  );
};

export default Sidebar;
