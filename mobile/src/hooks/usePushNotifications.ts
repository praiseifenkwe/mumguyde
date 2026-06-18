import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const tokenData = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  return tokenData.data;
}

export function usePushNotifications() {
  const session = useAuthStore((s) => s.session);
  const notificationListener = useRef<Notifications.EventSubscription>();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    if (!session?.user?.id) return;

    registerForPushNotificationsAsync().then((token) => {
      if (!token) return;

      const platform = Platform.OS === 'ios' ? 'ios' : 'android';
      api.registerToken({
        userId: session.user.id,
        token,
        platform,
      }).catch(() => {
        // Non-critical — token registration can retry on next launch
      });
    });

    notificationListener.current = Notifications.addNotificationReceivedListener((_notification) => {
      // Foreground notification received — no-op for now; badge handled by handler above
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener((_response) => {
      // User tapped notification — could navigate to relevant screen in future
    });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [session?.user?.id]);
}
