import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { Announcement } from '../../src/types';
import { AppHeader, EmptyState, PrimaryButton, sharedStyles } from '../../src/components/ui';
import { SkeletonCard } from '../../src/components/Skeleton';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import { colors, radii, shadow, softShadow } from '../../src/theme';

export default function AnnouncementsListScreen() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const { data } = await client
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setAnnouncements(data as Announcement[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const id = Date.now();
    const channel = client
      .channel(`announcements-realtime-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => { load(); })
      .subscribe();
    return () => { client.removeChannel(channel); };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function openDelete(target: Announcement) {
    setDeleteError('');
    setDeleteTarget(target);
  }

  async function confirmDelete() {
    const client = supabase;
    if (!client || !deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    const { error } = await client.from('announcements').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    if (error) {
      setDeleteError(error.message);
      return;
    }
    setAnnouncements((items) => items.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Announcements" subtitle="Publish advisories, event updates, and public notices." eyebrow="Public updates" showBack={false} />
          <View style={styles.list}>
            {[...Array(5)].map((_, i) => <AnimatedEntry key={i} delay={i * 60}><SkeletonCard /></AnimatedEntry>)}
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
          title="Announcements"
          subtitle="Publish advisories, event updates, and public notices for the barangay website."
          eyebrow="Public updates"
          showBack={false}
          right={<PrimaryButton label="New" icon="add-outline" onPress={() => router.push('/announcements/new')} style={styles.headerButton} />}
        />

        <FlatList
          data={announcements}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState icon="megaphone-outline" title="No announcements" subtitle="Create the first public update for residents." />
          }
          renderItem={({ item, index }) => (
            <AnimatedEntry delay={index * 50}>
              <View style={styles.cardWrap}>
                <Pressable
                  style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                  onPress={() => router.push(`/announcements/new?id=${item.id}`)}
                >
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.thumb} />
                  ) : (
                    <View style={styles.thumbPlaceholder}>
                      <Ionicons name="megaphone-outline" size={22} color={colors.navy} />
                    </View>
                  )}
                  <View style={styles.cardBody}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.cardDate}>
                        {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </Text>
                    </View>
                    <Text style={styles.cardContent} numberOfLines={2}>{item.content}</Text>
                  </View>
                </Pressable>
                <Pressable onPress={() => openDelete(item)} style={styles.deleteBtn} hitSlop={8}>
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </AnimatedEntry>
          )}
        />

        <DeleteConfirmModal
          visible={!!deleteTarget}
          title={deleteTarget?.title ?? ''}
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
  title,
  error,
  loading,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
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
          <Text style={styles.confirmTitle}>Delete announcement?</Text>
          <Text style={styles.confirmText} numberOfLines={3}>
            Remove "{title}"? This cannot be undone.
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
  headerButton: {
    minWidth: 86,
    minHeight: 42,
    paddingVertical: 10,
  },
  list: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 80,
    gap: 12,
  },
  cardWrap: {
    position: 'relative',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    ...shadow,
  },
  cardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.995 }],
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
  },
  thumbPlaceholder: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: '#E8EEF7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900',
    flex: 1,
  },
  cardContent: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  cardDate: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: '800',
  },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    ...softShadow,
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
