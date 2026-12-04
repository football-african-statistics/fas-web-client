import { useSyncExternalStore } from "react";
import { subscribeApiRegistry, apiStoreVersion } from "../data/apiRegistry";

/**
 * Versión del registro de datos de la API: vuelve a pintar el componente
 * cuando se carga un país (p. ej. la miga de pan, que lee `leaguesFor` y
 * `findClub` de forma síncrona).
 */
export const useApiRegistryVersion = () => useSyncExternalStore(subscribeApiRegistry, apiStoreVersion, apiStoreVersion);
