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
 * @param {string} query — documento GraphQL de subscription.
 * @param {object} [variables] — variables de la subscription.
 * @param {{ enabled?: boolean }} [options]
 * @returns {{ data: any, error: Error|null, isConnected: boolean }}
 */
export function useSubscription(query, variables = {}, options = {}) {
  const { enabled = true } = options;
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const unsubRef = useRef(null);

  /* Serializa variables para incluir en el dep array de forma estable. */
  const varsKey = JSON.stringify(variables);

  const cleanup = useCallback(() => {
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }
    setIsConnected(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      cleanup();
      return;
    }

    const client = getClient();
    const parsedVars = JSON.parse(varsKey);

    unsubRef.current = client.subscribe(
      { query, variables: parsedVars },
      {
        next: (result) => {
          setData(result.data);
          setIsConnected(true);
          if (result.errors?.length) {
            setError(new Error(result.errors[0].message));
          }
        },
        error: (err) => {
          setError(err instanceof Error ? err : new Error(String(err)));
          setIsConnected(false);
        },
        complete: () => {
          setIsConnected(false);
        },
      },
    );

    setIsConnected(true);

    return cleanup;
  }, [query, varsKey, enabled, cleanup]);

  return { data, error, isConnected };
}
