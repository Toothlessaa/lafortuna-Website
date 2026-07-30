import { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { Household, Resident } from '../../src/types';
import { AppHeader, EmptyState, sharedStyles } from '../../src/components/ui';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import Skeleton from '../../src/components/Skeleton';
import { colors, radii, shadow, softShadow } from '../../src/theme';

type AgeGroup = { label: string; count: number; pct: number };
type GenderCount = { label: string; count: number; pct: number; color: string };

const CHART_WIDTH = Dimensions.get('window').width - 72;

export default function PopulationScreen() {
  const [population, setPopulation] = useState(0);
  const [households, setHouseholds] = useState<Household[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'overview' | 'households' | 'residents'>('overview');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const [statsRes, hhRes, resRes] = await Promise.all([
      supabase.rpc('get_dashboard_stats').maybeSingle(),
      supabase.from('households').select('*').order('purok', { ascending: true }).order('household_no', { ascending: true }).limit(200),
      supabase.from('residents').select('*').order('last_name', { ascending: true }).limit(500),
    ]);
    if (statsRes.data) setPopulation((statsRes.data as Record<string, unknown>).population as number);
    if (statsRes.error) console.error('get_dashboard_stats error:', statsRes.error);
    if (hhRes.data) setHouseholds(hhRes.data as Household[]);
    if (hhRes.error) console.error('households fetch error:', hhRes.error);
    if (resRes.data) setResidents(resRes.data as Resident[]);
    if (resRes.error) console.error('residents fetch error:', resRes.error);
    setLoading(false);
  }, []);

  const householdMap = households.reduce((map, h) => ({ ...map, [h.id]: h }), {} as Record<number, Household>);

  useEffect(() => { void load(); }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const filteredResidents = residents.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (r.first_name ?? '').toLowerCase().includes(q) ||
      (r.last_name ?? '').toLowerCase().includes(q) ||
      (householdMap[r.household_id]?.household_code ?? '').toLowerCase().includes(q)
    );
  });

  const ageGroups: AgeGroup[] = (() => {
    const groups: Record<string, number> = { '0-14': 0, '15-30': 0, '31-45': 0, '46-60': 0, '60+': 0 };
    for (const r of residents) {
      if (r.age == null) continue;
      if (r.age <= 14) groups['0-14']++;
      else if (r.age <= 30) groups['15-30']++;
      else if (r.age <= 45) groups['31-45']++;
      else if (r.age <= 60) groups['46-60']++;
      else groups['60+']++;
    }
    const total = Object.values(groups).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(groups).map(([label, count]) => ({ label, count, pct: count / total }));
  })();

  const genders: GenderCount[] = (() => {
    const m = residents.filter((r) => r.sex?.toLowerCase() === 'male').length;
    const f = residents.filter((r) => r.sex?.toLowerCase() === 'female').length;
    const total = m + f || 1;
    return [
      { label: 'Male', count: m, pct: m / total, color: colors.info },
      { label: 'Female', count: f, pct: f / total, color: colors.violet },
    ];
  })();

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={sharedStyles.screen}>
        <AppHeader title="Population" subtitle="Residents, households, and demographics data." eyebrow="Census" />

        <View style={styles.tabRow}>
          {(['overview', 'households', 'residents'] as const).map((t) => (
            <Pressable
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => { setTab(t); setSearch(''); }}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'overview' ? 'Overview' : t === 'households' ? `Households (${households.length})` : `Residents (${residents.length})`}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'overview' ? (
          <OverviewTab
            loading={loading}
            refreshing={refreshing}
            onRefresh={onRefresh}
            population={population}
            households={households.length}
            ageGroups={ageGroups}
            genders={genders}
          />
        ) : tab === 'households' ? (
          <HouseholdsTab loading={loading} households={households} />
        ) : (
          <ResidentsTab
            loading={loading}
            residents={filteredResidents}
            search={search}
            onSearchChange={setSearch}
            householdMap={householdMap}
          />
        )}
      </View>
    </>
  );
}

function OverviewTab({
  loading, refreshing, onRefresh, population, households: hhCount, ageGroups, genders,
}: {
  loading: boolean; refreshing: boolean; onRefresh: () => void;
  population: number; households: number;
  ageGroups: AgeGroup[]; genders: GenderCount[];
}) {
  if (loading) {
    return (
      <ScrollView contentContainerStyle={sharedStyles.content}>
        {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} width="100%" height={80} borderRadius={16} style={{ marginBottom: 12 }} />)}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={sharedStyles.content}
    >
      <AnimatedEntry delay={0}>
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { borderLeftColor: colors.navy }]}>
            <Text style={styles.summaryValue}>{population.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>Population</Text>
          </View>
          <View style={[styles.summaryCard, { borderLeftColor: colors.gold }]}>
            <Text style={styles.summaryValue}>{hhCount}</Text>
            <Text style={styles.summaryLabel}>Households</Text>
          </View>
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={80}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Age Distribution</Text>
          <View style={styles.divider} />
          {ageGroups.map((g) => (
            <View key={g.label} style={styles.barRow}>
              <Text style={styles.barLabel}>{g.label}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(g.pct * 100, 2)}%`, backgroundColor: colors.navy }]} />
              </View>
              <Text style={styles.barCount}>{g.count}</Text>
            </View>
          ))}
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={120}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Gender Distribution</Text>
          <View style={styles.divider} />
          {genders.map((g) => (
            <View key={g.label} style={styles.barRow}>
              <Text style={styles.barLabel}>{g.label}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(g.pct * 100, 2)}%`, backgroundColor: g.color }]} />
              </View>
              <Text style={styles.barCount}>{g.count}</Text>
            </View>
          ))}
        </View>
      </AnimatedEntry>
    </ScrollView>
  );
}

function HouseholdsTab({ loading, households }: { loading: boolean; households: Household[] }) {
  if (loading) {
    return (
      <ScrollView contentContainerStyle={sharedStyles.content}>
        {[1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={70} borderRadius={16} style={{ marginBottom: 12 }} />)}
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={households}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={[sharedStyles.content, { paddingBottom: 120 }]}
      ListEmptyComponent={<EmptyState icon="home-outline" title="No households" subtitle="No households have been registered yet." />}
      renderItem={({ item }) => (
        <View style={styles.hhCard}>
          <View style={styles.hhTop}>
            <Ionicons name="home-outline" size={20} color={colors.navy} />
            <Text style={styles.hhCode}>{item.household_code}</Text>
          </View>
          <Text style={styles.hhDetail}>Purok {item.purok} · Sitio {item.sitio} · House {item.household_no}</Text>
          <Text style={styles.hhDetail}>{item.barangay ?? 'Barangay La Fortuna'}{item.municipality ? `, ${item.municipality}` : ''}</Text>
        </View>
      )}
    />
  );
}

function ResidentsTab({
  loading, residents, search, onSearchChange, householdMap,
}: {
  loading: boolean; residents: Resident[]; search: string; onSearchChange: (v: string) => void;
  householdMap: Record<number, Household>;
}) {
  if (loading) {
    return (
      <ScrollView contentContainerStyle={sharedStyles.content}>
        {[1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={70} borderRadius={16} style={{ marginBottom: 12 }} />)}
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={[sharedStyles.content, { paddingBottom: 8 }]}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.faint} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or household..."
            placeholderTextColor={colors.faint}
            value={search}
            onChangeText={onSearchChange}
          />
          {search ? (
            <Pressable onPress={() => onSearchChange('')}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <FlatList
        data={residents}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[sharedStyles.content, { paddingBottom: 120 }]}
        ListEmptyComponent={<EmptyState icon="people-outline" title="No matches" subtitle="No residents match your search." />}
        renderItem={({ item }) => (
          <View style={styles.resCard}>
            <View style={styles.resAvatar}>
              <Text style={styles.resAvatarText}>
                {(item.first_name?.[0] ?? '') + (item.last_name?.[0] ?? '')}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.resName}>
                {[item.first_name, item.middle_name, item.last_name].filter(Boolean).join(' ')}
              </Text>
              <Text style={styles.resMeta}>
                {householdMap[item.household_id]?.household_code ?? 'No household'} · {item.age ?? '?'} yrs · {item.sex ?? '—'}
              </Text>
              {item.occupation ? <Text style={styles.resMeta}>{item.occupation}</Text> : null}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  tab: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  tabActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  tabText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#fff',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    borderLeftWidth: 4,
    padding: 16,
    ...softShadow,
  },
  summaryValue: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 14,
    ...shadow,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 12,
    opacity: 0.5,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  barLabel: {
    width: 46,
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  barTrack: {
    flex: 1,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 9,
  },
  barCount: {
    width: 40,
    textAlign: 'right',
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  hhCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 8,
    ...softShadow,
  },
  hhTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  hhCode: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900',
  },
  hhDetail: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    minHeight: 48,
    ...softShadow,
  },
  searchInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 10,
  },
  resCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 8,
    ...softShadow,
  },
  resAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.goldSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resAvatarText: {
    color: '#946200',
    fontSize: 16,
    fontWeight: '900',
  },
  resName: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '900',
  },
  resMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});
