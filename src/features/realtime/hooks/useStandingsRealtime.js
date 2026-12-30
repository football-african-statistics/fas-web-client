import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSubscription } from "../../../lib/wsClient";

const STANDINGS_UPDATED = `
  subscription StandingsUpdated($stageId: ID!) {
    standingsUpdated(stageId: $stageId) {
      stageId
      competitionId
      seasonId
      updatedAt
    }
  }
`;

/**
 * FAS-024: suscripción real a los cambios de una tabla de posiciones.
 *
 * El websocket-service emite `standingsUpdated` después de persistir el
 * recálculo de una fase. Al recibirlo invalidamos el read model y las métricas
 * derivadas para que la UI vuelva a leer el dato autoritativo sin recargar.
 *
 * @param {string|undefined} stageId fase cuya tabla se observa.
 * @param {{enabled?: boolean, onChange?: (event: object) => void}} [options]
 * @returns {{isConnected: boolean, error: Error|null, lastUpdate: object|null, highlight: boolean}}
 */
export function useStandingsRealtime(stageId, { enabled = true, onChange } = {}) {
  const queryClient = useQueryClient();
  const [live, setLive] = useState(null);
  const clearRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    clearTimeout(clearRef.current);
    setLive(null);
  }, [stageId]);

  useEffect(() => () => clearTimeout(clearRef.current), []);

  const invalidateReadModels = useCallback(() => {
    if (!stageId) return;
    // Invalida sólo los read models de esta fase; las claves de react-query son
    // [kind, stageId, ...], así evitamos refrescar tablas de otras ligas.
    ["standings", "topScorers", "topMinutesPlayers", "topAssists", "teamForm"].forEach(
      (key) => queryClient.invalidateQueries({ queryKey: [key, stageId] }),
    );
  }, [queryClient, stageId]);

  const handleNext = useCallback(
    (data) => {
      const event = data?.standingsUpdated;
      if (!event || (stageId && event.stageId !== stageId)) return;

      setLive({ stageId: event.stageId, event, highlight: true });
      clearTimeout(clearRef.current);
      clearRef.current = setTimeout(() => {
        setLive((current) => (current ? { ...current, highlight: false } : current));
      }, 2500);

      invalidateReadModels();
      onChangeRef.current?.(event);
    },
    [invalidateReadModels, stageId],
  );

  const { error, isConnected } = useSubscription(
    STANDINGS_UPDATED,
    { stageId },
    { enabled: Boolean(enabled && stageId), onNext: handleNext },
  );

  // Al conectar o reconectar, cualquier evento emitido durante la desconexión
  // se pierde (Redis pub/sub no persiste): releemos el read model para
  // reconciliar el estado del cliente. invalidateQueries vuelve a consultar
  // las queries activas y además marca como stale las que no están montadas,
  // así una navegación posterior tampoco muestra una tabla obsoleta.
  useEffect(() => {
    if (isConnected && stageId) invalidateReadModels();
  }, [isConnected, stageId, invalidateReadModels]);

  const isCurrentStage = live !== null && live.stageId === stageId;
  return {
    error,
    isConnected,
    lastUpdate: isCurrentStage ? live.event : null,
    highlight: isCurrentStage ? live.highlight : false,
  };
}

export default useStandingsRealtime;