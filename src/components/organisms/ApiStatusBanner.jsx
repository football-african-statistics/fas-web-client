import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiAvailable, onApiStatus } from "../../lib/apiStatus";
import Icon from "../atoms/Icon";

/**
 * Aviso bajo el menú cuando la API de FAS no responde. La web sigue funcionando con
 * los datos públicos (Wikipedia, ESPN…), pero faltan los de la federación (noticias
 * de la redacción, vídeos, ligas y jugadores de la API…): el aviso lo explica en vez
 * de dejar que parezca que no existen. Desaparece solo en cuanto la API responde;
 * también se puede cerrar.
 */
const ApiStatusBanner = () => {
  const { t } = useTranslation();
  const [down, setDown] = useState(!isApiAvailable());
  const [closed, setClosed] = useState(false);
  useEffect(() => onApiStatus((ok) => { setDown(!ok); if (ok) setClosed(false); }), []);
  if (!down || closed) return null;
  return (
    <div className="api-banner" role="status">
      <span>
        <b>{t("status.apiDownTitle", "The FAS server isn't responding right now.")}</b>{" "}
        {t("status.apiDownDetail", "You're seeing the public data (leagues, squads, results). Federation data such as editorial news, videos and API competitions may be missing until it comes back.")}
      </span>
      <button type="button" className="api-banner-close" aria-label={t("status.close", "Close")} onClick={() => setClosed(true)}><Icon name="x" size={15} /></button>
    </div>
  );
};

export default ApiStatusBanner;
