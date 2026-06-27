import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const competitions = [
  { id: "afcon", name: "AFCON 2025", icon: "🏆", to: "/international/afcon" },
  { id: "cafCl", name: "CAF Champions League", icon: "⭐", to: "/international/caf-cl" },
  { id: "eliteOne", name: "MTN Elite One", icon: "⚽", to: "/league" },
  { id: "npfl", name: "NPFL Nigeria", icon: "🇳🇬", to: null },
];

/** Live competitions list on the home sidebar. */
const LiveCompetitions = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div className="sidebar-section">
      <div className="ss-title">{t("home.liveCompetitions")}</div>
      {competitions.map((comp) => (
        <div
          key={comp.id}
          className="comp-mini"
          role="button"
          tabIndex={0}
          onClick={() => comp.to && navigate(comp.to)}
        >
          <span className="comp-icon">{comp.icon}</span>
          <div>
            <div className="comp-name">{comp.name}</div>
            <div className="comp-sub">{t(`home.live.${comp.id}.sub`)}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LiveCompetitions;
