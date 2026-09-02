/**
 * Cliente WebSocket para subscriptions GraphQL (graphql-ws).
 *
 * Usa el subprotocolo graphql-transport-ws y envía el idToken como
 * connectionParams para autenticar la conexión.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "graphql-ws";
import { WS_URL } from "./env";
import { getIdToken } from "./authToken";

/** Instancia singleton del cliente WebSocket. Se crea lazily. */
let wsClient = null;

function getClient() {
  if (!wsClient) {
    wsClient = createClient({
      url: WS_URL,
      connectionParams: () => {
        const token = getIdToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
      /* Reconexión automática con backoff exponencial (defaults de graphql-ws). */
    });
  }
  return wsClient;
}

/**
 * Hook para consumir una subscription GraphQL.
 *
 * Los updates se entregan por el callback `onNext` (no como estado interno),
 * para evitar setState sincrónico dentro del effect. El hook expone solo el
 * estado de conexión y el último error.
 *
 * @param {string} query — documento GraphQL de subscription.
 * @param {object} [variables] — variables de la subscription.
 * @param {{ enabled?: boolean, onNext?: (data:any)=>void }} [options]
 * @returns {{ error: Error|null, isConnected: boolean }}
 */
export function useSubscription(query, variables = {}, options = {}) {
  const { enabled = true, onNext } = options;
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const unsubRef = useRef(null);
  const onNextRef = useRef(onNext);

  /* Mantener el callback fresco sin re-suscribir. */
  useEffect(() => {
    onNextRef.current = onNext;
  }, [onNext]);

  /* Serializa variables para incluir en el dep array de forma estable. */
  const varsKey = JSON.stringify(variables);

  const cleanup = useCallback(() => {
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      cleanup();
      return;
    }

    const client = getClient();
    const parsedVars = JSON.parse(varsKey);
    let active = true;

    unsubRef.current = client.subscribe(
      { query, variables: parsedVars },
      {
        next: (result) => {
          if (!active) return;
          setIsConnected(true);
          if (result.errors?.length) {
            setError(new Error(result.errors[0].message));
          }
          if (result.data) onNextRef.current?.(result.data);
        },
        error: (err) => {
          if (!active) return;
          setError(err instanceof Error ? err : new Error(String(err)));
          setIsConnected(false);
        },
        complete: () => {
          if (active) setIsConnected(false);
        },
      },
    );

    return () => {
      active = false;
      cleanup();
      setIsConnected(false);
    };
  }, [query, varsKey, enabled, cleanup]);

  return { error, isConnected };
}
