import { graphqlRequest } from "../../../lib/graphqlClient";

const PREFERENCES_FIELDS = `
  goalsEnabled
  resultsEnabled
  leagueIds
  clubIds
  playerIds
`;

const NOTIFICATION_FIELDS = `
  id
  type
  title
  body
  data
  readAt
  createdAt
  unreadCount
`;

const NOTIFICATION_PREFERENCES = `
  query NotificationPreferences {
    notificationPreferences { ${PREFERENCES_FIELDS} }
  }
`;

const UPDATE_NOTIFICATION_PREFERENCES = `
  mutation UpdateNotificationPreferences($input: UpdateNotificationPreferencesInput!) {
    updateNotificationPreferences(input: $input) { ${PREFERENCES_FIELDS} }
  }
`;

const MY_NOTIFICATIONS = `
  query MyNotifications($limit: Int) {
    myNotifications(limit: $limit) {
      items { ${NOTIFICATION_FIELDS} }
      unreadCount
    }
  }
`;

const MARK_NOTIFICATION_READ = `
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id)
  }
`;

export async function fetchNotificationPreferences({ signal } = {}) {
  const data = await graphqlRequest(NOTIFICATION_PREFERENCES, {}, { auth: true, signal });
  return data.notificationPreferences;
}

export async function updateNotificationPreferences(input) {
  const data = await graphqlRequest(
    UPDATE_NOTIFICATION_PREFERENCES,
    { input },
    { auth: true },
  );
  return data.updateNotificationPreferences;
}

export async function fetchMyNotifications(limit = 50, { signal } = {}) {
  const data = await graphqlRequest(
    MY_NOTIFICATIONS,
    { limit },
    { auth: true, signal },
  );
  return data.myNotifications;
}

export async function markNotificationRead(id) {
  const data = await graphqlRequest(MARK_NOTIFICATION_READ, { id }, { auth: true });
  return data.markNotificationRead;
}

export { NOTIFICATION_FIELDS };