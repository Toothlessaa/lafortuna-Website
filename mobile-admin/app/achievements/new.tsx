import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { supabase, achievementPhotosBucket } from '../../src/lib/supabase';
import type { Achievement } from '../../src/types';
import { AppHeader, PrimaryButton, sharedStyles } from '../../src/components/ui';
import { colors, radii, shadow, softShadow } from '../../src/theme';

const CATEGORIES = ['Student', 'Athlete', 'Volunteer', 'Outstanding Citizen'];

const CATEGORY_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string; soft: string }> = {
  Student: { icon: 'school-outline', color: colors.navy, soft: '#EEF2FF' },
  Athlete: { icon: 'medal-outline', color: '#946200', soft: colors.goldSoft },
  Volunteer: { icon: 'heart-outline', color: colors.success, soft: colors.successSoft },
  'Outstanding Citizen': { icon: 'ribbon-outline', color: colors.violet, soft: colors.violetSoft },
};

export default function AchievementFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [fullName, setFullName] = useState('');
  const [category, setCategory] = useState('Student');
  const [achievement, setAchievement] = useState('');
  const [year, setYear] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEditing);

  useEffect(() => {
    if (!id || !supabase) return;
    supabase.from('achievements').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (data) {
        const a = data as Achievement;
        setFullName(a.full_name);
        setCategory(a.category);
        setAchievement(a.achievement);
        setYear(a.year ?? '');
        setSortOrder(String(a.sort_order ?? 0));
        setPhotoUrl(a.photo_url);
      }
      setLoading(false);
    });
  }, [id]);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedPhoto(result.assets[0].uri);
    }
  }

  async function handleSave() {
    if (!supabase) return;
    if (!fullName.trim()) { Alert.alert('Validation', 'Full name is required.'); return; }
    if (!achievement.trim()) { Alert.alert('Validation', 'Achievement description is required.'); return; }

    setSaving(true);
    let finalPhotoUrl = photoUrl;

    if (selectedPhoto) {
      const ext = selectedPhoto.split('.').pop() ?? 'jpg';
      const fileName = `${Date.now()}-photo.${ext}`;
      const contentType = `image/${ext === 'png' ? 'png' : 'jpeg'}`;

      const response = await fetch(selectedPhoto);
      const file = await response.arrayBuffer();

      const { error: upErr } = await supabase.storage
        .from(achievementPhotosBucket)
        .upload(fileName, file, { upsert: false, contentType });

      if (upErr) { Alert.alert('Upload Failed', upErr.message); setSaving(false); return; }
      const { data: pub } = supabase.storage.from(achievementPhotosBucket).getPublicUrl(fileName);
      finalPhotoUrl = pub.publicUrl;
    }

    const payload = {
      full_name: fullName.trim(),
      category,
      achievement: achievement.trim(),
      year: year.trim() || null,
      photo_url: finalPhotoUrl,
      sort_order: parseInt(sortOrder, 10) || 0,
    };

    const result = isEditing
      ? await supabase.from('achievements').update(payload).eq('id', id!)
      : await supabase.from('achievements').insert(payload);

    if (result.error) { Alert.alert('Error', result.error.message); setSaving(false); return; }
    setSaving(false);
    router.back();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={sharedStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AppHeader
          title={isEditing ? 'Edit achievement' : 'New achievement'}
          subtitle="Recognize outstanding community members with a detailed profile."
          eyebrow="Recognition editor"
        />
        <ScrollView contentContainerStyle={sharedStyles.narrowContent}>
          <View style={styles.card}>
            <View style={styles.section}>
              <Text style={sharedStyles.label}>Full name</Text>
              <TextInput
                style={sharedStyles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full name of awardee"
                placeholderTextColor={colors.faint}
              />
            </View>

            <View style={styles.section}>
              <Text style={sharedStyles.label}>Category</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    style={[styles.chip, category === c && styles.chipActive]}
                    onPress={() => setCategory(c)}
                  >
                    <View style={[styles.chipIcon, { backgroundColor: CATEGORY_META[c].soft }]}> 
                      <Ionicons name={CATEGORY_META[c].icon} size={18} color={CATEGORY_META[c].color} />
                    </View>
                    <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
                    {category === c ? <Ionicons name="checkmark-circle" size={20} color={colors.gold} /> : null}
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={sharedStyles.label}>Achievement</Text>
              <TextInput
                style={[sharedStyles.input, styles.textArea]}
                value={achievement}
                onChangeText={setAchievement}
                placeholder="Describe the achievement..."
                placeholderTextColor={colors.faint}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={sharedStyles.label}>Year</Text>
                <TextInput
                  style={sharedStyles.input}
                  value={year}
                  onChangeText={setYear}
                  placeholder="e.g. 2025"
                  placeholderTextColor={colors.faint}
                />
              </View>
              <View style={styles.half}>
                <Text style={sharedStyles.label}>Sort</Text>
                <TextInput
                  style={sharedStyles.input}
                  value={sortOrder}
                  onChangeText={setSortOrder}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={colors.faint}
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={sharedStyles.label}>Photo</Text>
              <Pressable onPress={pickPhoto} style={({ pressed }) => [styles.imagePicker, pressed && styles.pressed]}>
                {selectedPhoto || photoUrl ? (
                  <View style={styles.imageWrap}>
                    <Image source={{ uri: selectedPhoto ?? photoUrl! }} style={styles.imagePreview} />
                    <View style={styles.imageBadge}><Text style={styles.imageBadgeText}>Change photo</Text></View>
                  </View>
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <View style={styles.uploadMark}><Text style={styles.uploadMarkText}>PH</Text></View>
                    <Text style={styles.imagePlaceholderText}>Select a profile photo</Text>
                  </View>
                )}
              </Pressable>
            </View>

            <PrimaryButton
              label={isEditing ? 'Update achievement' : 'Add achievement'}
              variant="gold"
              loading={saving}
              onPress={handleSave}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
    gap: 20,
    ...shadow,
  },
  section: { gap: 8 },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    width: '48%',
    minWidth: 132,
    minHeight: 72,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...softShadow,
  },
  chipActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  chipIcon: {
    width: 38,
    height: 38,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.muted,
    flex: 1,
  },
  chipTextActive: {
    color: '#fff',
  },
  imagePicker: { borderRadius: radii.lg, overflow: 'hidden' },
  pressed: { opacity: 0.88 },
  imageWrap: { position: 'relative' },
  imagePreview: { width: '100%', height: 230, borderRadius: radii.lg },
  imageBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: colors.navy,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  imageBadgeText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  imagePlaceholder: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    paddingVertical: 38,
    paddingHorizontal: 18,
    alignItems: 'center',
    backgroundColor: colors.surfaceSoft,
    gap: 8,
  },
  uploadMark: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.goldSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  uploadMarkText: { color: '#8A5D0A', fontSize: 13, fontWeight: '900' },
  imagePlaceholderText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
});
