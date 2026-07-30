import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { ContactMessage } from '../../src/types';
import { AppHeader, EmptyState, sharedStyles } from '../../src/components/ui';
import { SkeletonMessageCard } from '../../src/components/Skeleton';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import { colors, radii, shadow } from '../../src/theme';

const AVATAR_COLORS = [colors.navy, '#8A5D0A', colors.success, colors.violet, '#BE185D'];

export default function MessagesListScreen() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const { data } = await client
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setMessages(data as ContactMessage[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function handleDelete(id: string, name: string) {
    const client = supabase;
    if (!client) return;
    Alert.alert('Delete Message', `Remove message from "${name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await client.from('contact_messages').delete().eq('id', id);
          if (error) Alert.alert('Error', error.message);
          else load();
        },
      },
    ]);
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Messages" subtitle="Incoming contact form submissions." eyebrow="Inbox" showBack={false} />
          <View style={styles.list}>
            {[...Array(5)].map((_, i) => <AnimatedEntry key={i} delay={i * 50}><SkeletonMessageCard /></AnimatedEntry>)}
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
          title="Messages"
          subtitle="Incoming contact form submissions from citizens and residents."
          eyebrow="Inbox"
          showBack={false}
        />

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState icon="chatbubbles-outline" title="No messages" subtitle="Contact form submissions from residents will appear here." />
          }
          renderItem={({ item, index }) => {
            const initial = item.name.charAt(0).toUpperCase();
            const colorIdx = initial.charCodeAt(0) % AVATAR_COLORS.length;
            return (
              <AnimatedEntry delay={index * 50}>
                <View style={styles.card}>
                  <View style={[styles.avatar, { backgroundColor: AVATAR_COLORS[colorIdx] }]}>
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.cardDate}>
                        {new Date(item.created_at).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric',
                        })}
                      </Text>
                    </View>

                    {item.email ? (
                      <Text style={styles.cardContact}>{item.email}</Text>
                    ) : null}
                    {item.contact_number ? (
                      <Text style={styles.cardContact}>{item.contact_number}</Text>
                    ) : null}

                    <Text style={styles.cardMessage} numberOfLines={2}>{item.message}</Text>
                  </View>

                  <Pressable
                    onPress={() => handleDelete(item.id, item.name)}
                    style={styles.deleteBtn}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </AnimatedEntry>
            );
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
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
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    ...shadow,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.ink,
    flex: 1,
  },
  cardDate: {
    fontSize: 11,
    color: colors.faint,
    fontWeight: '700',
  },
  cardContact: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 1,
    fontWeight: '600',
  },
  cardMessage: {
    fontSize: 13,
    color: '#475569',
    marginTop: 5,
    lineHeight: 19,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
