import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { DocumentRequest } from '../../src/types';
import { AppHeader, EmptyState, sharedStyles } from '../../src/components/ui';
import { SkeletonListCard } from '../../src/components/Skeleton';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import { colors, radii, shadow } from '../../src/theme';

const STATUSES = ['All', 'Pending', 'Processing', 'Ready for Pickup', 'Released', 'Rejected'] as const;

const STATUS_COLORS: Record<string, string> = {
  Pending: '#F59E0B',
  Processing: '#175CD3',
  'Ready for Pickup': '#6941C6',
  Released: '#067647',
  Rejected: '#B42318',
};

export default function RequestsListScreen() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const query = client.from('document_requests').select('*',{count:'exact'})
      .order('created_at', { ascending: false }).order('id');
    if (statusFilter !== 'All') query.eq('status', statusFilter);
    const { data, count } = await query.range(page*50,page*50+49);
    setRequests(data ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, [page,statusFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const id = Date.now();
    const channel = client
      .channel(`requests-realtime-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'document_requests' }, () => { load(); })
      .subscribe();
    return () => { client.removeChannel(channel); };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Requests" subtitle="Review and process resident document requests." eyebrow="Service requests" showBack={false} />
          <View style={styles.list}>
            {[...Array(5)].map((_, i) => <AnimatedEntry key={i} delay={i * 50}><SkeletonListCard /></AnimatedEntry>)}
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={sharedStyles.screen}>
        <AppHeader
          title="Requests"
          subtitle="Review, process, and manage resident document requests."
          eyebrow="Service requests"
          showBack={false}
        />

        <ScrollableTabs
          items={STATUSES.map((s) => ({ key: s, label: s, count: s === statusFilter ? total : 0 }))}
          selected={statusFilter}
          onSelect={s => { setStatusFilter(s); setPage(0); }}
        />

        <FlatList
          data={requests}
          ListFooterComponent={<View style={{flexDirection:'row',justifyContent:'space-between',padding:16}}>
            {page > 0 && <Text onPress={()=>setPage(page-1)}>Previous</Text>}
            {total > (page+1)*50 && <Text onPress={()=>setPage(page+1)}>Next</Text>}
          </View>}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState icon="document-text-outline" title="No requests" subtitle={statusFilter !== 'All' ? `No ${statusFilter.toLowerCase()} requests found.` : 'Document requests from residents will appear here.'} />
          }
          renderItem={({ item, index }) => {
            const sc = STATUS_COLORS[item.status] ?? colors.muted;
            return (
              <AnimatedEntry delay={index * 50}>
                <Pressable
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                  onPress={() => router.push(`/requests/${item.id}`)}
                >
                  <View style={[styles.statusSide, { backgroundColor: sc }]} />
                  <View style={styles.cardBody}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardName} numberOfLines={1}>{item.full_name}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: sc + '15' }]}>
                        <Text style={[styles.statusText, { color: sc }]}>{item.status}</Text>
                      </View>
                    </View>
                    <Text style={styles.cardDoc}>{item.document_type}</Text>
                    <Text style={styles.cardDate}>
                      {new Date(item.created_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.faint} />
                </Pressable>
              </AnimatedEntry>
            );
          }}
        />
      </View>
    </>
  );
}

function ScrollableTabs({
  items,
  selected,
  onSelect,
}: {
  items: { key: string; label: string; count: number }[];
  selected: string;
  onSelect: (k: string) => void;
}) {
  return (
    <ScrollableTabRow>
      {items.map((item) => (
        <Pressable
          key={item.key}
          style={[styles.tab, selected === item.key && styles.tabActive]}
          onPress={() => onSelect(item.key)}
        >
          <Text style={[styles.tabLabel, selected === item.key && styles.tabLabelActive]}>
            {item.label}
          </Text>
          {item.count > 0 ? (
            <View style={[styles.tabCount, selected === item.key && styles.tabCountActive]}>
              <Text style={[styles.tabCountText, selected === item.key && styles.tabCountTextActive]}>
                {item.count}
              </Text>
            </View>
          ) : null}
        </Pressable>
      ))}
    </ScrollableTabRow>
  );
}

function ScrollableTabRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.tabRow}>{children}</View>;
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 8,
    gap: 6,
    maxWidth: 980,
    width: '100%',
    alignSelf: 'center',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  tabActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  tabLabelActive: {
    color: '#fff',
  },
  tabCount: {
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: colors.bg,
  },
  tabCountActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.faint,
  },
  tabCountTextActive: {
    color: '#fff',
  },
  list: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 96,
    gap: 10,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
    overflow: 'hidden',
    ...shadow,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.995 }],
  },
  statusSide: {
    width: 5,
    alignSelf: 'stretch',
  },
  cardBody: {
    flex: 1,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.ink,
    flex: 1,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardDoc: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 3,
    fontWeight: '600',
  },
  cardDate: {
    fontSize: 12,
    color: colors.faint,
    fontWeight: '700',
    marginTop: 5,
  },
});
