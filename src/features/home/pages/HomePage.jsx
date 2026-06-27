import { useDispatch } from "react-redux";
import { setSelectedCountry } from "../../../app/slices/countrySlice";
import AfricaMap from "../../map/components/AfricaMap";
import Sidebar from "../../sidebar/components/Sidebar";

/**
 * Home — interactive map + platform sidebar (FAS mockup layout).
 * The 3D globe (AfricaMap, react-globe.gl) is intentionally left unchanged and
 * simply placed inside the mockup's `map-area`.
 */
const HomePage = () => {
  const dispatch = useDispatch();
  const handleCountrySelect = (country) => {
    if (country) dispatch(setSelectedCountry(country));
  };

  return (
    <div className="map-hero">
      <div className="map-area">
        <AfricaMap onCountrySelect={handleCountrySelect} />
      </div>
      <Sidebar />
    </div>
  );
};

export default HomePage;
