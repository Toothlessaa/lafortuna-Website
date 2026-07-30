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
import { supabase, announcementImagesBucket } from '../../src/lib/supabase';
import type { Announcement } from '../../src/types';
import { AppHeader, PrimaryButton, sharedStyles } from '../../src/components/ui';
import { colors, radii, shadow } from '../../src/theme';

export default function AnnouncementFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isEditing = Boolean(id);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEditing);

  useEffect(() => {
    if (!id || !supabase) return;
    supabase.from('announcements').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (data) {
        const a = data as Announcement;
        setTitle(a.title);
        setContent(a.content);
        setImageUrl(a.image_url);
      }
      setLoading(false);
    });
  }, [id]);

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
    }
  }

  async function handleSave() {
    if (!supabase) return;
    if (!title.trim()) { Alert.alert('Validation', 'Title is required.'); return; }
    if (!content.trim()) { Alert.alert('Validation', 'Content is required.'); return; }

    setSaving(true);
    let finalImageUrl = imageUrl;

    if (selectedImage) {
      const ext = selectedImage.split('.').pop() ?? 'jpg';
      const fileName = `${Date.now()}-upload.${ext}`;
      const contentType = `image/${ext === 'png' ? 'png' : 'jpeg'}`;

      const response = await fetch(selectedImage);
      const file = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from(announcementImagesBucket)
        .upload(fileName, file, { upsert: false, contentType });

      if (uploadError) {
        Alert.alert('Upload Failed', uploadError.message);
        setSaving(false);
        return;
      }

      const { data: pub } = supabase.storage.from(announcementImagesBucket).getPublicUrl(fileName);
      finalImageUrl = pub.publicUrl;
    }

    const payload = {
      title: title.trim(),
      content: content.trim(),
      image_url: finalImageUrl,
      updated_at: new Date().toISOString(),
    };

    const result = isEditing
      ? await supabase.from('announcements').update(payload).eq('id', id!)
      : await supabase.from('announcements').insert(payload);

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
          title={isEditing ? 'Edit announcement' : 'New announcement'}
          subtitle="Write concise public updates with a clear title, message, and optional image."
          eyebrow="Content editor"
        />
        <ScrollView contentContainerStyle={sharedStyles.narrowContent}>
          <View style={styles.card}>
            <View style={styles.section}>
              <Text style={sharedStyles.label}>Title</Text>
              <TextInput
                style={sharedStyles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Announcement title"
                placeholderTextColor={colors.faint}
              />
            </View>

            <View style={styles.section}>
              <Text style={sharedStyles.label}>Content</Text>
              <TextInput
                style={[sharedStyles.input, styles.textArea]}
                value={content}
                onChangeText={setContent}
                placeholder="Write the announcement content..."
                placeholderTextColor={colors.faint}
                multiline
                numberOfLines={6}
              />
            </View>

            <View style={styles.section}>
              <Text style={sharedStyles.label}>Image</Text>
              <Pressable onPress={pickImage} style={({ pressed }) => [styles.imagePicker, pressed && styles.pressed]}>
                {selectedImage || imageUrl ? (
                  <View style={styles.imageWrap}>
                    <Image source={{ uri: selectedImage ?? imageUrl! }} style={styles.imagePreview} />
                    <View style={styles.imageBadge}><Text style={styles.imageBadgeText}>Change image</Text></View>
                  </View>
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <View style={styles.uploadMark}><Text style={styles.uploadMarkText}>IMG</Text></View>
                    <Text style={styles.imagePlaceholderText}>Select a cover image</Text>
                    <Text style={styles.imageHint}>Recommended for announcements shown on the public site.</Text>
                  </View>
                )}
              </Pressable>
            </View>

            <PrimaryButton
              label={isEditing ? 'Update announcement' : 'Publish announcement'}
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
  textArea: { minHeight: 150, textAlignVertical: 'top' },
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
  imageHint: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
