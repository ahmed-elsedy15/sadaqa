export type NotificationPreferences = {
  daily: boolean;
  friday: boolean;
  morningAzkar: boolean;
  eveningAzkar: boolean;
};

export type NotificationPreferenceKey = keyof NotificationPreferences;

export const notificationPreferenceKey = "sadaqa-notification-preferences";
export const defaultNotificationPreferences: NotificationPreferences = {
  daily: true,
  friday: true,
  morningAzkar: false,
  eveningAzkar: false,
};
export const disabledNotificationPreferences: NotificationPreferences = {
  daily: false,
  friday: false,
  morningAzkar: false,
  eveningAzkar: false,
};

export function readNotificationPreferences(): NotificationPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(notificationPreferenceKey) ?? "null");
    return {
      daily: typeof value?.daily === "boolean" ? value.daily : defaultNotificationPreferences.daily,
      friday: typeof value?.friday === "boolean" ? value.friday : defaultNotificationPreferences.friday,
      morningAzkar: typeof value?.morningAzkar === "boolean" ? value.morningAzkar : false,
      eveningAzkar: typeof value?.eveningAzkar === "boolean" ? value.eveningAzkar : false,
    };
  } catch {
    return defaultNotificationPreferences;
  }
}

export function saveNotificationPreferences(preferences: NotificationPreferences) {
  try {
    localStorage.setItem(notificationPreferenceKey, JSON.stringify(preferences));
  } catch {
    // The notification API remains authoritative if local storage is unavailable.
  }
}
