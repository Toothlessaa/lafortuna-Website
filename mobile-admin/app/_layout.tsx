import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../src/lib/supabase';
import { isRemembered } from '../src/services/authService';
import {
  registerForPushNotifications,
  showLocalNotification,
  subscribeToNotificationResponses,
  unregisterFromPushNotifications,
} from '../src/services/notificationService';
import LoadingScreen from '../src/components/LoadingScreen';
import BottomTabBar from '../src/components/BottomTabBar';
import HamburgerMenu from '../src/components/HamburgerMenu';
import { colors } from '../src/theme';

const AUTH_ROUTES = ['/welcome', '/login', '/forgot-password', '/verify-otp'];

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const pathname = usePathname();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const web = globalThis as typeof globalThis & {
      document?: Document;
      navigator?: Navigator;
      window?: Window & typeof globalThis;
    };
    if (!web.document) return;

    const ensureLink = (rel: string, href: string) => {
      let link = web.document!.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!link) {
        link = web.document!.createElement('link');
        link.rel = rel;
        web.document!.head.appendChild(link);
      }
      link.href = href;
    };

    const ensureMeta = (name: string, content: string) => {
      let meta = web.document!.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!meta) {
        meta = web.document!.createElement('meta');
        meta.name = name;
        web.document!.head.appendChild(meta);
      }
      meta.content = content;
    };

    ensureLink('manifest', '/manifest.webmanifest');
    ensureLink('apple-touch-icon', '/icon.svg');
    ensureMeta('theme-color', '#0F172A');
    ensureMeta('apple-mobile-web-app-capable', 'yes');
    ensureMeta('apple-mobile-web-app-title', 'LF Admin');
    ensureMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');

    if (!web.navigator || !('serviceWorker' in web.navigator)) return;
    const register = () => {
      web.navigator!.serviceWorker.register('/sw.js').catch(() => undefined);
    };
    if (web.document.readyState === 'complete') register();
    else web.window?.addEventListener('load', register, { once: true });

    return () => web.window?.removeEventListener('load', register);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return;
    }
    const client = supabase;

    client.auth.getSession().then(async ({ data: { session: s } }) => {
      if (s) {
        const remembered = await isRemembered();
        if (!remembered) {
          await client.auth.signOut();
          setSession(null);
          return;
        }
      }
      setSession(s);
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => listener?.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const userId = session?.user?.id;
    if (userId) {
      void registerForPushNotifications(userId);
    } else if (session === null) {
      void unregisterFromPushNotifications();
    }
  }, [session]);

  useEffect(() => {
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    void subscribeToNotificationResponses((screen) => {
      if (screen === 'requests') router.push('/requests');
    }).then((unsub) => {
      if (disposed) unsub();
      else unsubscribe = unsub;
    });
    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    const client = supabase;
    const id = Date.now();
    const channel = client
      .channel(`admin-request-alerts-${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'document_requests' },
        (payload) => {
          const row = payload.new as { id?: string; full_name?: string; document_type?: string } | undefined;
          void showLocalNotification(
            'New document request',
            row?.full_name && row?.document_type
              ? `${row.full_name} requested ${row.document_type}`
              : 'A resident submitted a new document request.',
            row?.id ? { screen: 'requests', requestId: row.id } : undefined,
          );
        },
      )
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, [session?.user]);

  useEffect(() => {
    if (session === null && pathname !== '/' && !AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
      router.replace('/login');
    }
  }, [session, pathname]);

  if (session === undefined) {
    return <LoadingScreen label="Initializing..." />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="verify-otp" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="announcements" />
        <Stack.Screen name="achievements" />
        <Stack.Screen name="requests" />
        <Stack.Screen name="messages" />
      </Stack>
      {session ? (
        <>
          <HamburgerMenu />
          <BottomTabBar />
        </>
      ) : null}
    </View>
  );
}
