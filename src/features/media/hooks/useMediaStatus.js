/**
 * Suscripción en vivo a los cambios de estado de los media assets de una
 * entidad (moderación, antivirus, transcodificación). El backend emite el
 * evento `mediaStatusUpdate` por WebSocket (websocket-service) cada vez que un
 * asset cambia de estado; este hook dispara `onChange` para que el consumidor
 * refresque su lista sin polling ni recargas manuales.
 *
 * Si `ownerId` es nulo (p.ej. el panel admin que lista todo lo subido), se
 * suscribe de forma global y recibe los eventos de todas las entidades.
 */
import { useSubscription } from "../../../lib/wsClient";

const MEDIA_STATUS_SUBSCRIPTION = `
  subscription MediaStatus($ownerType: String, $ownerId: ID) {
    mediaStatusUpdate(ownerType: $ownerType, ownerId: $ownerId) {
      mediaAssetId
      ownerType
      ownerId
      status
      avStatus
      transcodeStatus
      kind
      updatedAt
    }
  }
`;

/**
 * @param {object} params
 * @param {string} [params.ownerType]
 * @param {string} [params.ownerId]
 * @param {boolean} [params.enabled]
 * @param {(update:object)=>void} [params.onChange] — recibe el evento de cambio.
 * @returns {{ error: Error|null, isConnected: boolean }}
 */
export function useMediaStatus({ ownerType, ownerId, enabled = true, onChange } = {}) {
  return useSubscription(
    MEDIA_STATUS_SUBSCRIPTION,
    { ownerType: ownerType || null, ownerId: ownerId || null },
    {
      enabled,
      onNext: (data) => {
        if (data?.mediaStatusUpdate) onChange?.(data.mediaStatusUpdate);
      },
    },
  );
}
