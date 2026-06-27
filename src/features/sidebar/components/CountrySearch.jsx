import { useState } from "react";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { setSearchTerm } from "../../../app/slices/countrySlice";

const CountrySearch = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState("");

  const handleSearch = (e) => {
    const value = e.target.value;
    setLocalSearch(value);
    dispatch(setSearchTerm(value));
  };

  return (
    <div className="relative w-full">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none">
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
        placeholder={t("home.searchCountry")}
        value={localSearch}
        onChange={handleSearch}
        className="w-full pl-9 pr-4 py-1.5 bg-[#0C1625] border border-white/5 rounded-lg text-xs text-white placeholder-white/25 focus:outline-none focus:border-[#00D46A]/40 focus:ring-1 focus:ring-[#00D46A]/20 transition-all duration-200"
      />
    </div>
  );
};

export default CountrySearch;
