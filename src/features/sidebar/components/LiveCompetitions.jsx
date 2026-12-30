import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { competitionPath } from "../../competitions/utils/competitionHelpers";
import Icon from "../../../components/atoms/Icon";

/* Contenido de demostración mientras la API no tenga competiciones activas. */
const competitions = [
  { id: "afcon", name: "AFCON 2025", icon: "🏆", to: "/international/afcon" },
  { id: "cafCl", name: "CAF Champions League", icon: "⭐", to: "/international/caf-cl" },
  { id: "eliteOne", name: "MTN Elite One", icon: "⚽", to: "/league" },
  { id: "npfl", name: "NPFL Nigeria", icon: "🇳🇬", to: null },
];

const ICON = { LEAGUE: "⚽", CUP: "🏆", HYBRID: "⭐" };

/**
 * Competiciones en curso en el sidebar de la home. API-first: las competiciones
 * activas (`isActive`), cada una enlazada a su página (`competitionPath`).
 */
const LiveCompetitions = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const api = useCompetitions({ page: 1, limit: 50 });
  const active = (api.data?.items ?? []).filter((c) => c.isActive);
  const items = active.length
    ? active.slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      icon: ICON[c.competitionType] ?? "⚽",
      to: competitionPath(c),
      sub: [c.countryCode ?? "CAF", c.competitionType].filter(Boolean).join(" · "),
    }))
    : competitions.map((c) => ({ ...c, sub: t(`home.live.${c.id}.sub`) }));

  return (
    <div className="sidebar-section">
      <div className="ss-title">{t("home.liveCompetitions")}</div>
      {items.map((comp) => (
        <div
          key={comp.id}
          className="comp-mini"
          role="button"
          tabIndex={0}
          onClick={() => comp.to && navigate(comp.to)}
        >
          <span className="comp-icon"><Icon name={comp.icon} size={20} /></span>
          <div>
            <div className="comp-name">{comp.name}</div>
            <div className="comp-sub">{comp.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LiveCompetitions;
