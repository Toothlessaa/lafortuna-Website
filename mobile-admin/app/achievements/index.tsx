import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { Achievement } from '../../src/types';
import { AppHeader, EmptyState, PrimaryButton, sharedStyles } from '../../src/components/ui';
import { SkeletonAchievementCard } from '../../src/components/Skeleton';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import { colors, radii, shadow, softShadow } from '../../src/theme';

const CATEGORIES = ['All', 'Student', 'Athlete', 'Volunteer', 'Outstanding Citizen'];

const CATEGORY_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string; soft: string }> = {
  All: { icon: 'sparkles-outline', color: colors.navy, soft: colors.bg },
  Student: { icon: 'school-outline', color: colors.navy, soft: '#EEF2FF' },
  Athlete: { icon: 'medal-outline', color: '#946200', soft: colors.goldSoft },
  Volunteer: { icon: 'heart-outline', color: colors.success, soft: colors.successSoft },
  'Outstanding Citizen': { icon: 'ribbon-outline', color: colors.violet, soft: colors.violetSoft },
};

const CATEGORY_COLORS: Record<string, string> = {
  Student: colors.navy,
  Athlete: '#8A5D0A',
  Volunteer: colors.success,
  'Outstanding Citizen': colors.violet,
};

export default function AchievementsListScreen() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const { data } = await client
      .from('achievements')
      .select('*')
      .order('sort_order', { ascending: true })
      .limit(100);
    if (data) setAchievements(data as Achievement[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const id = Date.now();
    const channel = client
      .channel(`achievements-realtime-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'achievements' }, () => { load(); })
      .subscribe();
    return () => { client.removeChannel(channel); };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function openDelete(target: Achievement) {
    setDeleteError('');
    setDeleteTarget(target);
  }

  async function confirmDelete() {
    const client = supabase;
    if (!client || !deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    const { error } = await client.from('achievements').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    if (error) {
      setDeleteError(error.message);
      return;
    }
    setAchievements((items) => items.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const filtered = categoryFilter === 'All'
    ? achievements
    : achievements.filter((a) => a.category === categoryFilter);

  const categoryCounts = achievements.reduce((acc, achievement) => {
    acc[achievement.category] = (acc[achievement.category] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Achievements" subtitle="Feature awardees and outstanding community members." eyebrow="Recognition" showBack={false} />
          <View style={styles.filterShell}>
            {CATEGORIES.map((c) => (
              <View key={c} style={styles.chip}>
                <View style={styles.chipIconGhost} />
                <Text style={styles.chipText}>{c}</Text>
              </View>
            ))}
          </View>
          <View style={styles.list}>
            <View style={styles.row}>
              {[...Array(2)].map((_, i) => <SkeletonAchievementCard key={i} />)}
            </View>
            <View style={styles.row}>
              {[...Array(2)].map((_, i) => <SkeletonAchievementCard key={i} />)}
            </View>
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
          title="Achievements"
          subtitle="Feature awardees, scholars, and outstanding community members."
          eyebrow="Recognition"
          showBack={false}
          right={<PrimaryButton label="New" icon="add-outline" onPress={() => router.push('/achievements/new')} style={styles.headerBtn} />}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterShell}
          style={{ maxWidth: 980, alignSelf: 'center', width: '100%' }}
        >
          {CATEGORIES.map((c) => {
            const active = categoryFilter === c;
            const meta = CATEGORY_META[c];
            const count = c === 'All' ? achievements.length : (categoryCounts[c] ?? 0);
            return (
              <Pressable
                key={c}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategoryFilter(c)}
              >
                <View style={[styles.chipIcon, { backgroundColor: active ? colors.goldSoft : meta.soft }]}>
                  <Ionicons name={meta.icon} size={15} color={active ? '#946200' : meta.color} />
                </View>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                <View style={[styles.chipCount, active && styles.chipCountActive]}>
                  <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>{count}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          numColumns={2}
          columnWrapperStyle={styles.row}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState icon="trophy-outline" title="No achievements" subtitle="Recognize community members by adding an achievement." />
          }
          renderItem={({ item, index }) => {
            const catColor = CATEGORY_COLORS[item.category] ?? colors.muted;
            return (
              <AnimatedEntry delay={index * 60} style={{ flex: 1 }}>
                <View style={styles.cardWrap}>
                  <Pressable
                    style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                    onPress={() => router.push(`/achievements/new?id=${item.id}`)}
                  >
                    {item.photo_url ? (
                      <Image source={{ uri: item.photo_url }} style={styles.photo} />
                    ) : (
                      <View style={[styles.photoPlaceholder, { backgroundColor: catColor + '15' }]}>
                        <Ionicons name="person-outline" size={28} color={catColor} />
                      </View>
                    )}

                    <View style={styles.cardBody}>
                      <Text style={styles.cardName} numberOfLines={1}>{item.full_name}</Text>
                      <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
                        <Text style={[styles.badgeText, { color: catColor }]}>{item.category}</Text>
                      </View>
                      <Text style={styles.cardAchievement} numberOfLines={2}>{item.achievement}</Text>
                      {item.year ? <Text style={styles.cardYear}>{item.year}</Text> : null}
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => openDelete(item)}
                    style={styles.deleteBtn}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={13} color={colors.danger} />
                  </Pressable>
                </View>
              </AnimatedEntry>
            );
          }}
        />

        <DeleteConfirmModal
          visible={!!deleteTarget}
          name={deleteTarget?.full_name ?? ''}
          error={deleteError}
          loading={deleting}
          onCancel={() => { if (!deleting) setDeleteTarget(null); }}
          onConfirm={confirmDelete}
        />
      </View>
    </>
  );
}

function DeleteConfirmModal({
  visible,
  name,
  error,
  loading,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  name: string;
  error: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalBackdrop}>
        <View style={styles.confirmCard}>
          <View style={styles.confirmIcon}>
            <Ionicons name="trash-outline" size={24} color={colors.danger} />
          </View>
          <Text style={styles.confirmTitle}>Delete achievement?</Text>
          <Text style={styles.confirmText} numberOfLines={3}>
            Remove "{name}"? This cannot be undone.
          </Text>
          {error ? <Text style={styles.confirmError}>{error}</Text> : null}

          <View style={styles.confirmActions}>
            <Pressable disabled={loading} style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable disabled={loading} style={[styles.confirmDeleteBtn, loading && styles.disabledBtn]} onPress={onConfirm}>
              {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.confirmDeleteText}>Delete</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerBtn: {
    minWidth: 86,
    minHeight: 42,
    paddingVertical: 10,
  },
  filterShell: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    minHeight: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 8,
    paddingRight: 10,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...softShadow,
  },
  chipActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  chipIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipIconGhost: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.muted,
  },
  chipTextActive: {
    color: '#fff',
  },
  chipCount: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipCountActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  chipCountText: {
    color: colors.faint,
    fontSize: 11,
    fontWeight: '900',
  },
  chipCountTextActive: {
    color: '#fff',
  },
  list: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingBottom: 96,
  },
  row: { gap: 12, marginBottom: 12 },
  cardWrap: {
    flex: 1,
    position: 'relative',
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.995 }] },
  photo: { width: '100%', height: 130 },
  photoPlaceholder: {
    width: '100%',
    height: 130,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { padding: 14, gap: 4 },
  cardName: { fontSize: 16, fontWeight: '900', color: colors.ink },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  cardAchievement: { fontSize: 13, color: colors.muted, lineHeight: 18, marginTop: 4 },
  cardYear: { fontSize: 12, color: colors.faint, fontWeight: '700', marginTop: 2 },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.42)',
    justifyContent: 'center',
    padding: 20,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 22,
    ...shadow,
  },
  confirmIcon: {
    width: 52,
    height: 52,
    borderRadius: 20,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  confirmText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  confirmError: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 12,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  cancelText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '900',
  },
  confirmDeleteBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.danger,
  },
  confirmDeleteText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
