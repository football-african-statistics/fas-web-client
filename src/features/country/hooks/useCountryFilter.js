import { useSearchParams } from "react-router-dom";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";

/**
 * País elegido en un listado, sincronizado con `?country=<ISO>` para que la URL
 * se pueda compartir. Devuelve [iso | null, setIso].
 */
export function useCountryFilter() {
  const [params, setParams] = useSearchParams();
  const raw = String(params.get("country") ?? "").toUpperCase();
  const iso = AFRICA_COUNTRIES[raw] ? raw : null;
  const setIso = (next) => {
    const p = new URLSearchParams(params);
    if (next) p.set("country", next); else p.delete("country");
    setParams(p, { replace: true });
  };
  return [iso, setIso];
}
