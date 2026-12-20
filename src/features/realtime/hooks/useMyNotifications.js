import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/hooks/useAuth";
import { useSubscription } from "../../../lib/wsClient";
import { getIdToken } from "../../../lib/authToken";
import { fetchMyNotifications, markNotificationRead } from "../api/notificationsApi";

const MY_NOTIFICATION = `
  subscription MyNotification {
    myNotification {
      id
      type
      title
      body
      data
      createdAt
      update
    }
  }
`;

/**
 * FP-71: loads the durable in-app history and keeps it in sync with the
 * authenticated `myNotification` subscription. The server only publishes the
 * authenticated user's channel; this hook also de-duplicates on id.
 */
export function useMyNotifications({ limit = 50 } = {}) {
  const { isAuthenticated } = useAuth();
  // A persisted Redux user is not enough: the server must receive a real
  // idToken. Avoid opening authenticated queries/subscriptions as anonymous
  // when localStorage survived but the token was cleared.
  const enabled = Boolean(isAuthenticated && getIdToken());
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["myNotifications", limit],
    queryFn: ({ signal }) => fetchMyNotifications(limit, { signal }),
    enabled,
  });

  const onNext = useCallback(
    (data) => {
      const incoming = data?.myNotification;
      if (!incoming?.id) return;
      qc.setQueryData(["myNotifications", limit], (current) => {
        const items = current?.items ?? [];
        const index = items.findIndex((item) => item.id === incoming.id);
        if (index !== -1) {
          // Edit/cancel: replace the existing notification in place and keep
          // its read state and position. Do not increment the unread count.
          const next = [...items];
          next[index] = {
            ...next[index],
            ...incoming,
            readAt: next[index].readAt,
          };
          return { ...current, items: next };
        }
        if (incoming.update) return current;
        return {
          items: [{ ...incoming, readAt: null, unreadCount: (current?.unreadCount ?? 0) + 1 }, ...items],
          unreadCount: (current?.unreadCount ?? 0) + 1,
        };
      });
    },
    [limit, qc],
  );

  const realtime = useSubscription(MY_NOTIFICATION, {}, { enabled, onNext });

  // A reconnect can happen after events were published. Re-read the durable
  // history so gaps in the non-persistent pub/sub stream do not leave the UI
  // stale. The first connection is not a reconciliation; a later transition
  // offline → online is.
  const connectedNow = useRef(false);
  const hasConnectedOnce = useRef(false);
  useEffect(() => {
    if (!enabled) {
      connectedNow.current = false;
      hasConnectedOnce.current = false;
      return;
    }
    if (!realtime.isConnected) {
      connectedNow.current = false;
      return;
    }
    if (!hasConnectedOnce.current) {
      hasConnectedOnce.current = true;
      connectedNow.current = true;
      return;
    }
    if (!connectedNow.current) {
      connectedNow.current = true;
      qc.invalidateQueries({ queryKey: ["myNotifications"] });
    }
  }, [enabled, qc, realtime.isConnected]);

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: (_, id) => {
      qc.setQueryData(["myNotifications", limit], (current) => {
        if (!current) return current;
        const wasUnread = current.items.some((item) => item.id === id && !item.readAt);
        return {
          items: current.items.map((item) =>
            item.id === id ? { ...item, readAt: new Date().toISOString() } : item,
          ),
          unreadCount: Math.max(0, current.unreadCount - (wasUnread ? 1 : 0)),
        };
      });
    },
  });

  return {
    items: query.data?.items ?? [],
    unreadCount: query.data?.unreadCount ?? 0,
    isLoading: query.isLoading,
    error: query.error ?? realtime.error,
    isConnected: realtime.isConnected,
    markRead: markRead.mutate,
  };
}

export default useMyNotifications;