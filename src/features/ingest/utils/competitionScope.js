/**
 * Construye las referencias de ámbito de una competición a partir de la
 * federación elegida explícitamente por el revisor.
 *
 * No infiere país/federación desde el nombre del equipo. Si falta la
 * federación o su país ISO, devuelve un objeto vacío: la competición se
 * mantiene internacional o pendiente de clasificación.
 */
export function competitionScopeReferences(federation) {
  const federationId = federation?.id;
  const iso = String(federation?.country?.isoCode ?? "").trim().toUpperCase();
  if (!federationId || !/^[A-Z]{2}$/.test(iso)) return {};
  return {
    competitionFederationId: federationId,
    competitionCountryCode: iso,
  };
}