import { Platform } from 'react-native';
import * as Device from 'expo-device';
import { supabase } from '../lib/supabase';

const isWeb = Platform.OS === 'web';

let notifications: typeof import('expo-notifications') | null = null;

async function getNotifications(): Promise<typeof import('expo-notifications') | null> {
  if (isWeb) return null;
  if (!notifications) notifications = await import('expo-notifications');
  return notifications;
}

const pendingLocal = new Map<string, string>();
const PENDING_LIMIT = 100;

function rememberPending(requestId: string, identifier: string) {
  pendingLocal.set(requestId, identifier);
  if (pendingLocal.size > PENDING_LIMIT) {
    const oldest = pendingLocal.keys().next().value;
    if (oldest !== undefined) pendingLocal.delete(oldest);
  }
}

if (!isWeb) {
  void import('expo-notifications').then(async (Notifications) => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('requests', {
        name: 'Document requests',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0B1D3A',
      });
    }

    Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data as { requestId?: unknown } | undefined;
      if (typeof data?.requestId !== 'string') return;
      const identifier = pendingLocal.get(data.requestId);
      if (!identifier) return;
      pendingLocal.delete(data.requestId);
      void Notifications.cancelScheduledNotificationAsync(identifier);
    });
  });
}

export async function registerForPushNotifications(userId: string): Promise<void> {
  if (isWeb || !supabase || Platform.OS !== 'android') return;

  const Notifications = await getNotifications();
  if (!Notifications || !Device.isDevice) return;

  const current = await Notifications.getPermissionsAsync();
  let granted = current.status === 'granted';
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync();
    granted = requested.status === 'granted';
  }
  if (!granted) return;

  try {
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (!token) return;
    await supabase
      .from('push_tokens')
      .upsert({ user_id: userId, token: String(token), platform: 'android' }, { onConflict: 'token' });
  } catch (error) {
    console.warn('Push registration failed', error);
  }
}

export async function unregisterFromPushNotifications(): Promise<void> {
  if (isWeb || !supabase || Platform.OS !== 'android') return;

  const Notifications = await getNotifications();
  if (!Notifications) return;

  try {
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (!token) return;
    await supabase.from('push_tokens').delete().eq('token', String(token));
  } catch (error) {
    console.warn('Push unregister failed', error);
  }
}

export async function showLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<void> {
  if (isWeb) return;

  const Notifications = await getNotifications();
  if (!Notifications) return;

  const identifier = await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default', data },
    trigger: null,
  });
  const requestId = data?.requestId;
  if (typeof requestId === 'string') rememberPending(requestId, identifier);
}

export async function subscribeToNotificationResponses(
  onScreen: (screen: string) => void,
): Promise<() => void> {
  if (isWeb) return () => undefined;

  const Notifications = await getNotifications();
  if (!Notifications) return () => undefined;

  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as { screen?: unknown } | undefined;
    if (typeof data?.screen === 'string') onScreen(data.screen);
  });
  return () => subscription.remove();
}
