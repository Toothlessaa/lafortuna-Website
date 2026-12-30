import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { MetricCard, PrimaryButton, sharedStyles } from '../src/components/ui';
import { SkeletonMetric, SkeletonCard } from '../src/components/Skeleton';
import AnimatedEntry from '../src/components/AnimatedEntry';
import { getIsOnline, subscribeToConnectivity } from '../src/utils/connectivity';
import { colors, radii, softShadow } from '../src/theme';

type DashboardStats = {
  population: number;
  officials: number;
  announcements: number;
  ordinances: number;
  projects: number;
  projects_completed: number;
  projects_ongoing: number;
  projects_upcoming: number;
  achievements: number;
  messages: number;
  medicines: number;
  medicines_low_stock: number;
  households: number;
  purok_count: number;
  farmers: number;
  farms: number;
  pest_reports: number;
  pest_reports_active: number;
  programs: number;
  programs_active: number;
};

type Counts = {
  announcements: number;
  achievements: number;
  requests: number;
  messages: number;
  residents: number;
  households: number;
};

type MenuItem = {
  key: string;
  label: string;
  summary: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'navy' | 'gold' | 'violet' | 'info';
  route: string;
  adminOnly?: boolean;
};

const MENU_ITEMS: MenuItem[] = [
  { key:'revenue', label:'Cash report', summary:'Office receipts and totals.',icon:'cash-outline',tone:'gold',route:'/revenue' },
  {
    key: 'announcements', label: 'Announcements',
    summary: 'Publish news, advisories, and service reminders.',
    icon: 'megaphone-outline', tone: 'navy', route: '/announcements',
  },
  {
    key: 'achievements', label: 'Achievements',
    summary: 'Feature residents, students, athletes, and volunteers.',
    icon: 'trophy-outline', tone: 'gold', route: '/achievements',
  },
  {
    key: 'requests', label: 'Requests',
    summary: 'Review document requests and payment details.',
    icon: 'document-text-outline', tone: 'violet', route: '/requests',
    adminOnly: true,
  },
  {
    key: 'messages', label: 'Messages',
    summary: 'Read and clear contact form submissions.',
    icon: 'chatbubbles-outline', tone: 'info', route: '/messages',
    adminOnly: true,
  },
];

function markToneStyle(tone: string) {
  const map: Record<string, object> = {
    navy: { backgroundColor: colors.navy + '15' },
    gold: { backgroundColor: colors.goldSoft },
    violet: { backgroundColor: colors.violetSoft },
    info: { backgroundColor: colors.infoSoft },
  };
  return map[tone] ?? map.navy;
}

function iconToneColor(tone: string) {
  const map: Record<string, string> = {
    navy: colors.navy,
    gold: '#8A5D0A',
    violet: colors.violet,
    info: colors.info,
  };
  return map[tone] ?? colors.navy;
}

export default function DashboardScreen() {
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [counts, setCounts] = useState<Counts>({
    announcements: 0, achievements: 0, requests: 0, messages: 0,
    residents: 0, households: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);
  const onlineRef = useRef(true);

  const roles = adminRole?.split(',') ?? [];

  const load = useCallback(async () => {
    if (!supabase) return;
    const client = supabase;

    try {
      const [statsRes, reqRes] = await Promise.all([
        client.rpc('get_dashboard_stats').maybeSingle(),
        client.from('document_requests').select('id', { count: 'exact', head: true }),
      ]);

      const stats = statsRes.data as DashboardStats | null;
      setCounts({
        announcements: stats?.announcements ?? 0,
        achievements: stats?.achievements ?? 0,
        requests: reqRes.count ?? 0,
        messages: stats?.messages ?? 0,
        residents: stats?.population ?? 0,
        households: stats?.households ?? 0,
      });
    } catch {
      Alert.alert(
        'Load Failed',
        onlineRef.current
          ? 'Unable to load data. Check your internet connection and try again.'
          : 'No internet connection. Data may not load. Please turn on your data.'
      );
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { router.replace('/login'); return; }
      supabase!
        .from('admin_users')
        .select('role')
        .eq('user_id',session.user.id)
        .then(({ data }) => {
          if (data?.length) setAdminRole(data.map(a => a.role).join(','));
          else router.replace('/login');
          setLoading(false);
        });
    });
  }, []);

  useEffect(() => { if (adminRole) load(); }, [adminRole, load]);

  useEffect(() => {
    getIsOnline().then((isOnline) => {
      onlineRef.current = isOnline;
      setOnline(isOnline);
    });
    const unsubscribe = subscribeToConnectivity((isOnline) => {
      const wasOnline = onlineRef.current;
      onlineRef.current = isOnline;
      setOnline(isOnline);
      if (!isOnline && wasOnline) {
        Alert.alert('No Internet Connection', 'You are offline. Data may not load properly. Please turn on your data.');
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const id = Date.now();
    const channel = client
      .channel(`dashboard-realtime-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => { load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'achievements' }, () => { load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'document_requests' }, () => { load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, () => { load(); })
      .subscribe();
    return () => { client.removeChannel(channel); };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const visibleItems = MENU_ITEMS.filter(i => roles.includes(i.key === 'revenue' ? 'treasurer' : i.key === 'requests' ? 'secretary' : 'content_manager'));

  if (loading) {
    return (
      <View style={sharedStyles.screen}>
        {!online ? <OfflineBanner /> : null}
        <ScrollView contentContainerStyle={styles.content} stickyHeaderIndices={[0]}>
          <AnimatedEntry delay={0}>
            <View style={styles.pageHeader}>
              <View>
                <Text style={styles.pageTitle}>Dashboard</Text>
                <Text style={styles.pageSub}>Loading barangay operations...</Text>
              </View>
            </View>
          </AnimatedEntry>
          <AnimatedEntry delay={100}><View style={styles.metricsGrid}>
            {[...Array(6)].map((_, i) => <SkeletonMetric key={i} />)}
          </View></AnimatedEntry>
          <View style={{ marginTop: 12 }}>
            <SkeletonCard />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={sharedStyles.screen}>
      {!online ? <OfflineBanner /> : null}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        stickyHeaderIndices={[0]}
      >
      <AnimatedEntry delay={0}>
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>Dashboard</Text>
            <Text style={styles.pageSub}>Barangay operations at a glance</Text>
          </View>
          <View style={styles.headerBadge}>
            <View style={styles.headerBadgeDot} />
            <Text style={styles.headerBadgeText}>Live data</Text>
          </View>
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={100}>
        <View style={styles.metricsGrid}>
          <MetricCard value={counts.residents} label="Residents" tone="navy" icon="people-outline" />
          <MetricCard value={counts.households} label="Households" tone="gold" icon="home-outline" />
          <MetricCard value={counts.announcements} label="Announcements" tone="info" icon="megaphone-outline" />
          <MetricCard value={counts.achievements} label="Achievements" tone="success" icon="trophy-outline" />
          {roles.includes('secretary') ? <MetricCard value={counts.requests} label="Requests" tone="info" icon="document-text-outline" /> : null}
          {roles.includes('content_manager') ? <MetricCard value={counts.messages} label="Messages" tone="success" icon="chatbubbles-outline" /> : null}
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={200}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Manage workspace</Text>
          <Text style={styles.sectionSub}>Choose a module to review or publish content.</Text>
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={300}>
        <View style={styles.menuGrid}>
          {visibleItems.map((item) => (
            <WorkspaceCard
              key={item.key}
              item={item}
              count={counts[item.key as keyof Counts] || 0}
            />
          ))}
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={400}>
        <View style={styles.quickPanel}>
          <View>
            <Text style={styles.quickTitle}>Fast publish</Text>
            <Text style={styles.quickSub}>Create public content without leaving the dashboard.</Text>
          </View>
          <View style={styles.quickActions}>
            <PrimaryButton label="New announcement" icon="megaphone-outline" onPress={() => router.push('/announcements/new')} style={styles.quickBtn} />
            <PrimaryButton label="New achievement" variant="gold" icon="trophy-outline" onPress={() => router.push('/achievements/new')} style={styles.quickBtn} />
          </View>
        </View>
      </AnimatedEntry>
      </ScrollView>
    </View>
  );
}

function OfflineBanner() {
  return (
    <View style={styles.offlineBanner}>
      <Ionicons name="cloud-offline-outline" size={16} color="#8A5D0A" />
      <Text style={styles.offlineBannerText}>No internet connection — data may not load.</Text>
    </View>
  );
}

function WorkspaceCard({ item, count }: { item: MenuItem; count: number }) {
  return (
    <Pressable
      style={styles.menuCard}
      onPress={() => router.push(item.route)}
    >
      <View style={[styles.menuMark, markToneStyle(item.tone)]}>
        <Ionicons name={item.icon} size={23} color={iconToneColor(item.tone)} />
      </View>
      <View style={styles.menuBody}>
        <View style={styles.menuTitleRow}>
          <Text style={styles.menuLabel}>{item.label}</Text>
          <View style={styles.menuPill}>
            <Text style={styles.menuPillText}>{count}</Text>
          </View>
        </View>
        <Text style={styles.menuSummary}>{item.summary}</Text>
      </View>
      <View>
        <Ionicons name="arrow-forward" size={20} color={colors.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 112,
    gap: 24,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  offlineBannerText: {
    flex: 1,
    color: '#8A5D0A',
    fontSize: 13,
    fontWeight: '700',
  },
  pageHeader: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginLeft: 56,
    paddingVertical: 12,
    paddingRight: 8,
    backgroundColor: 'rgba(248,250,252,0.94)',
  },
  pageTitle: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1.2,
    lineHeight: 38,
  },
  pageSub: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  headerBadge: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
  },
  headerBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  headerBadgeText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '900',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  sectionHead: {
    marginTop: 4,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  sectionSub: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 3,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  menuCard: {
    flex: 1,
    minWidth: 270,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 132,
    ...softShadow,
  },
  menuMark: {
    width: 54,
    height: 54,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuBody: {
    flex: 1,
  },
  menuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  menuLabel: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
    flex: 1,
  },
  menuPill: {
    minWidth: 34,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  menuPillText: {
    color: '#946200',
    fontSize: 12,
    fontWeight: '900',
  },
  menuSummary: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  quickPanel: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
    ...softShadow,
  },
  quickTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '900',
  },
  quickSub: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 3,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickBtn: {
    minWidth: 170,
  },
});
