import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/hooks/useAuth";
import { getIdToken } from "../../../lib/authToken";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from "../api/notificationsApi";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isTargetId = (value) => UUID_RE.test(String(value ?? "").trim());

export const DEFAULT_PREFERENCES = {
  goalsEnabled: true,
  resultsEnabled: true,
  leagueIds: [],
  clubIds: [],
  playerIds: [],
};

/**
 * Favorites are the user's explicit "follow" selection. Only entries carrying
 * a real backend id can be subscribed to; old browser-only favorites use a
 * route as refId and are intentionally ignored until re-saved with ids.
 */
export function targetsFromFavorites(favorites = []) {
  const targets = { leagueIds: [], clubIds: [], playerIds: [] };
  for (const favorite of favorites) {
    if (favorite?.competitionId) targets.leagueIds.push(favorite.competitionId);
    if (favorite?.teamId) targets.clubIds.push(favorite.teamId);
    if (favorite?.playerId) targets.playerIds.push(favorite.playerId);
  }
  return {
    leagueIds: [...new Set(targets.leagueIds)],
    clubIds: [...new Set(targets.clubIds)],
    playerIds: [...new Set(targets.playerIds)],
  };
}

export function useNotificationPreferences({ favorites } = {}) {
  const { isAuthenticated } = useAuth();
  const enabled = Boolean(isAuthenticated && getIdToken());
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["notificationPreferences"],
    queryFn: ({ signal }) => fetchNotificationPreferences({ signal }),
    enabled,
    staleTime: 60_000,
  });

  const save = useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: (preferences) => {
      qc.setQueryData(["notificationPreferences"], preferences);
      qc.invalidateQueries({ queryKey: ["myNotifications"] });
    },
  });

  const savePreferences = useCallback(
    async (patch) => {
      // Another tab/device may have changed targets since this query was
      // cached. Read the latest preferences before applying the patch so a
      // toggle never wipes a target added elsewhere.
      const fresh = await qc.fetchQuery({
        queryKey: ["notificationPreferences"],
        queryFn: ({ signal }) => fetchNotificationPreferences({ signal }),
        staleTime: 0,
      });
      return save.mutateAsync({ ...(fresh ?? DEFAULT_PREFERENCES), ...patch });
    },
    [qc, save],
  );

  /**
   * Favorites with backend ids are an explicit subscription signal. Merge
   * newly followed targets into the persisted preferences once; never remove
   * manually-added ids and never treat a legacy route ref as a UUID.
   */
  const syncFavorites = useCallback(
    async (favoritesInput = favorites) => {
      if (!enabled || !query.data || !favoritesInput?.length) return null;
      const current = query.data;
      const fromFavorites = targetsFromFavorites(favoritesInput);
      const merged = {
        leagueIds: [...new Set([...(current.leagueIds ?? []), ...fromFavorites.leagueIds])],
        clubIds: [...new Set([...(current.clubIds ?? []), ...fromFavorites.clubIds])],
        playerIds: [...new Set([...(current.playerIds ?? []), ...fromFavorites.playerIds])],
      };
      const changed =
        merged.leagueIds.length !== (current.leagueIds ?? []).length ||
        merged.clubIds.length !== (current.clubIds ?? []).length ||
        merged.playerIds.length !== (current.playerIds ?? []).length;
      if (!changed) return current;
      return save.mutateAsync({ ...current, ...merged });
    },
    [enabled, favorites, query.data, save],
  );

  return {
    preferences: query.data ?? DEFAULT_PREFERENCES,
    isLoading: query.isLoading,
    isSaving: save.isPending,
    error: query.error ?? save.error,
    save: savePreferences,
    syncFavorites,
  };
}