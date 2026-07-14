/**
 * Configuración de entorno del cliente.
 * Las variables VITE_* se inyectan en build time por Vite (import.meta.env).
 */

/** URL del endpoint GraphQL. Cae a localhost si no hay VITE_API_URL. */
export const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/graphql";
