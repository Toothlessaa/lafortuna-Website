import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../src/lib/supabase';
import LoadingScreen from '../src/components/LoadingScreen';
import BottomTabBar, { BOTTOM_BAR_HEIGHT } from '../src/components/BottomTabBar';
import HamburgerMenu from '../src/components/HamburgerMenu';
import { colors } from '../src/theme';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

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

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => listener?.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return <LoadingScreen label="Initializing..." />;
  }

  if (session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="dashboard" />
          <Stack.Screen name="announcements" />
          <Stack.Screen name="achievements" />
          <Stack.Screen name="requests" />
          <Stack.Screen name="messages" />
        </Stack>
        <HamburgerMenu />
        <BottomTabBar />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
    </Stack>
  );
}
