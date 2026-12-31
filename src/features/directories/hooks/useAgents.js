import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchAgents, fetchAgent, fetchAgentContacts } from "../api/agentsApi";
import { getIdToken } from "../../../lib/authToken";
import { useAuth } from "../../auth/hooks/useAuth";
import { useUserSubscription } from "../../checkout/hooks/useCheckout";

export const agentKeys = {
  list: (filters) => ["agents", "list", filters],
  detail: (id) => ["agents", "detail", id],
  contacts: (ids) => ["agents", "contacts", [...ids].sort()],
};

export function useAgents(
  { page = 1, limit = 200, name, countryCode, licenseStatus, nationality } = {},
  { enabled = true } = {},
) {
  const filters = { page, limit, name, countryCode, licenseStatus, nationality };
  return useQuery({
    queryKey: agentKeys.list(filters),
    queryFn: ({ signal }) => fetchAgents({ ...filters, signal }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

export function useAgent(id) {
  return useQuery({
    queryKey: agentKeys.detail(id),
    queryFn: ({ signal }) => fetchAgent(id, { signal }),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

/**
 * Contact details are only fetched when the signed-in user has a live token
 * and their subscription plan grants contact access; the backend enforces the
 * same rule via `agentContacts` (auth + agents:contact permission).
 */
export function useAgentContacts(ids, { enabled = true } = {}) {
  return useQuery({
    queryKey: agentKeys.contacts(ids ?? []),
    queryFn: ({ signal }) => fetchAgentContacts(ids, { signal }),
    enabled: Boolean(enabled) && Boolean(ids?.length),
    staleTime: 5 * 60_000,
  });
}

/** Whether the current member can see contact details (real plan + live token). */
export function useContactAccess() {
  const { isAuthenticated } = useAuth();
  const live = isAuthenticated && Boolean(getIdToken());
  const subscription = useUserSubscription({ enabled: live });
  return {
    live,
    hasContactAccess: Boolean(live && subscription.data?.plan?.hasContactAccess),
    isLoading: live && subscription.isLoading,
  };
}
