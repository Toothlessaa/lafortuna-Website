import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { DocumentRequest, RequestStatus } from '../../src/types';
import { AppHeader, sharedStyles } from '../../src/components/ui';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import Skeleton from '../../src/components/Skeleton';
import { colors, radii, shadow, softShadow } from '../../src/theme';

const STATUSES: RequestStatus[] = ['Pending', 'Processing', 'Ready for Pickup', 'Released', 'Rejected'];

const STATUS_COLORS: Record<RequestStatus, string> = {
  Pending: '#F59E0B',
  Processing: '#175CD3',
  'Ready for Pickup': '#6941C6',
  Released: '#067647',
  Rejected: '#B42318',
};

const PAYMENT_COLORS: Record<string, string> = {
  not_applicable: colors.faint,
  pending_verification: '#F59E0B',
  paid: '#067647',
  rejected: '#B42318',
};

type PreviewState = {
  title: string;
  url: string | null;
  loading: boolean;
};

type StorageBucket = 'valid-ids' | 'proof-of-payments' | 'or-images';

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [request, setRequest] = useState<DocumentRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const load = useCallback(async () => {
    if (!id || !supabase) return;
    const { data, error } = await supabase
      .from('document_requests')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) Alert.alert('Error', error.message);
    if (data) setRequest(data as DocumentRequest);
    setLoading(false);
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function updateStatus(status: RequestStatus) {
    if (!request || !supabase || status === request.status) {
      setStatusPickerVisible(false);
      return;
    }
    setSavingStatus(true);
    const { data, error } = await supabase
      .from('document_requests')
      .update({ status })
      .eq('id', request.id)
      .select('*')
      .maybeSingle();
    setSavingStatus(false);

    if (error) {
      Alert.alert('Update failed', error.message);
      return;
    }

    setRequest((current) => (data ? data as DocumentRequest : current ? { ...current, status } : current));
    setStatusPickerVisible(false);
    Alert.alert('Status updated', `Request moved to ${status}.`);
  }

  async function openAttachment(title: string, value: string | null, bucket: StorageBucket) {
    if (!value || !supabase) return;
    setPreview({ title, url: null, loading: true });

    if (value.startsWith('http')) {
      setPreview({ title, url: value, loading: false });
      return;
    }

    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(value, 600);
    if (error) {
      setPreview(null);
      Alert.alert('Unable to open image', error.message);
      return;
    }
    setPreview({ title, url: data?.signedUrl ?? null, loading: false });
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Request detail" subtitle="Loading request details..." eyebrow="Review" />
          <View style={sharedStyles.narrowContent}>
            <AnimatedEntry delay={0}><Skeleton width="100%" height={56} borderRadius={12} style={{ marginBottom: 14 }} /></AnimatedEntry>
            <AnimatedEntry delay={60}>
              <View style={styles.card}>
                <Skeleton width={120} height={14} />
                <View style={styles.divider} />
                {[1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={styles.skelRow}>
                    <Skeleton width="30%" height={13} />
                    <Skeleton width="50%" height={13} />
                  </View>
                ))}
              </View>
            </AnimatedEntry>
            <AnimatedEntry delay={120}>
              <View style={styles.card}>
                <Skeleton width={100} height={14} />
                <View style={styles.divider} />
                {[1, 2, 3].map((i) => (
                  <View key={i} style={styles.skelRow}>
                    <Skeleton width="30%" height={13} />
                    <Skeleton width="50%" height={13} />
                  </View>
                ))}
              </View>
            </AnimatedEntry>
          </View>
        </View>
      </>
    );
  }

  if (!request) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Request not found</Text>
      </View>
    );
  }

  const sc = STATUS_COLORS[request.status] ?? colors.muted;
  const pc = PAYMENT_COLORS[request.payment_status] ?? colors.faint;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={sharedStyles.screen}>
        <AppHeader
          title="Request detail"
          subtitle="Review resident details, uploaded IDs, payment receipts, and update request status."
          eyebrow="Review"
        />
        <ScrollView contentContainerStyle={sharedStyles.narrowContent}>
          <AnimatedEntry delay={0}>
            <View style={[styles.statusBar, { backgroundColor: sc + '12' }]}> 
              <Pressable
                style={[styles.statusBadge, { backgroundColor: sc }]}
                onPress={() => setStatusPickerVisible(true)}
              >
                <Text style={styles.statusBadgeText}>{request.status}</Text>
                <Ionicons name="chevron-down" size={14} color="#fff" />
              </Pressable>
              <Text style={styles.submitted}>
                Submitted {new Date(request.created_at).toLocaleDateString('en-US', {
                  month: 'long', day: 'numeric', year: 'numeric',
                })}
              </Text>
            </View>
          </AnimatedEntry>

          <AnimatedEntry delay={50}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Personal information</Text>
              <View style={styles.divider} />
              <InfoRow label="Name" value={request.full_name} />
              <InfoRow label="Address" value={request.address} />
              {request.purok ? <InfoRow label="Purok" value={request.purok} /> : null}
              <InfoRow label="Contact" value={request.contact_number} />
              {request.email ? <InfoRow label="Email" value={request.email} /> : null}
            </View>
          </AnimatedEntry>

          <AnimatedEntry delay={100}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Document details</Text>
              <View style={styles.divider} />
              <InfoRow label="Type" value={request.document_type} />
              <InfoRow label="Purpose" value={request.purpose} />
              {request.message ? <InfoRow label="Message" value={request.message} /> : null}
              {request.valid_id_url ? (
                <AttachmentButton
                  title="Submitted valid ID"
                  subtitle="Tap to view the resident's ID photo"
                  icon="id-card-outline"
                  onPress={() => openAttachment('Submitted valid ID', request.valid_id_url, 'valid-ids')}
                />
              ) : null}
            </View>
          </AnimatedEntry>

          <AnimatedEntry delay={150}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Payment</Text>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Status</Text>
                <View style={[styles.paymentBadge, { backgroundColor: pc + '18' }]}> 
                  <Text style={[styles.paymentText, { color: pc }]}> 
                    {request.payment_status.replace(/_/g, ' ')}
                  </Text>
                </View>
              </View>
              {request.payment_status === 'paid' ? (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>OR Issued</Text>
                  <View style={[styles.paymentBadge, { backgroundColor: request.or_issued ? '#06764718' : '#B4231818' }]}> 
                    <Text style={[styles.paymentText, { color: request.or_issued ? '#067647' : '#B42318' }]}> 
                      {request.or_issued ? 'Issued' : 'Not issued'}
                    </Text>
                  </View>
                </View>
              ) : null}
              {request.fee_amount ? (
                <InfoRow label="Fee" value={`PHP ${Number(request.fee_amount).toFixed(2)}`} />
              ) : null}
              {request.payment_method ? (
                <InfoRow label="Method" value={request.payment_method} />
              ) : null}
              {request.payment_notes ? (
                <InfoRow label="Notes" value={request.payment_notes} />
              ) : null}
              {request.proof_of_payment_url ? (
                <AttachmentButton
                  title="Payment receipt"
                  subtitle="Tap to view uploaded proof of payment"
                  icon="receipt-outline"
                  onPress={() => openAttachment('Payment receipt', request.proof_of_payment_url, 'proof-of-payments')}
                />
              ) : null}
              {request.or_image_url ? (
                <AttachmentButton
                  title="Official receipt"
                  subtitle="Tap to view the uploaded OR image"
                  icon="document-attach-outline"
                  onPress={() => openAttachment('Official receipt', request.or_image_url, 'or-images')}
                />
              ) : null}
            </View>
          </AnimatedEntry>
        </ScrollView>
      </View>

      <StatusPickerModal
        visible={statusPickerVisible}
        currentStatus={request.status}
        saving={savingStatus}
        onClose={() => setStatusPickerVisible(false)}
        onSelect={updateStatus}
      />
      <ImagePreviewModal preview={preview} onClose={() => setPreview(null)} />
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function AttachmentButton({
  title,
  subtitle,
  icon,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable style={({ pressed }) => [styles.attachment, pressed && styles.attachmentPressed]} onPress={onPress}>
      <View style={styles.attachmentIcon}>
        <Ionicons name={icon} size={24} color={colors.navy} />
      </View>
      <View style={styles.attachmentText}>
        <Text style={styles.attachmentTitle}>{title}</Text>
        <Text style={styles.attachmentSub}>{subtitle}</Text>
      </View>
      <Ionicons name="expand-outline" size={20} color={colors.faint} />
    </Pressable>
  );
}

function StatusPickerModal({
  visible,
  currentStatus,
  saving,
  onClose,
  onSelect,
}: {
  visible: boolean;
  currentStatus: RequestStatus;
  saving: boolean;
  onClose: () => void;
  onSelect: (status: RequestStatus) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <View>
              <Text style={styles.sheetTitle}>Update status</Text>
              <Text style={styles.sheetSub}>Choose the next request state.</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.statusList}>
            {STATUSES.map((status) => {
              const active = status === currentStatus;
              const color = STATUS_COLORS[status];
              return (
                <Pressable
                  key={status}
                  disabled={saving}
                  style={({ pressed }) => [
                    styles.statusOption,
                    active && styles.statusOptionActive,
                    pressed && !saving && styles.statusOptionPressed,
                  ]}
                  onPress={() => onSelect(status)}
                >
                  <View style={[styles.statusDot, { backgroundColor: color }]} />
                  <Text style={[styles.statusOptionText, active && styles.statusOptionTextActive]}>{status}</Text>
                  {active ? <Ionicons name="checkmark-circle" size={22} color={color} /> : null}
                </Pressable>
              );
            })}
          </View>

          {saving ? (
            <View style={styles.savingRow}>
              <ActivityIndicator size="small" color={colors.gold} />
              <Text style={styles.savingText}>Saving status...</Text>
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ImagePreviewModal({ preview, onClose }: { preview: PreviewState | null; onClose: () => void }) {
  return (
    <Modal visible={!!preview} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.imageBackdrop}>
        <View style={styles.imageTopBar}>
          <Text style={styles.imageTitle}>{preview?.title}</Text>
          <Pressable style={styles.imageCloseBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
        </View>

        {preview?.loading ? (
          <View style={styles.imageLoading}>
            <ActivityIndicator size="large" color={colors.gold} />
            <Text style={styles.imageLoadingText}>Opening image...</Text>
          </View>
        ) : preview?.url ? (
          <Image source={{ uri: preview.url }} style={styles.previewImage} resizeMode="contain" />
        ) : (
          <Text style={styles.imageLoadingText}>Image unavailable</Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  errorText: { fontSize: 16, color: colors.danger, fontWeight: '700' },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 14,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadgeText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  submitted: { fontSize: 13, color: colors.muted, fontWeight: '600', flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 12,
    ...shadow,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 10, opacity: 0.5 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  infoLabel: { fontSize: 13, fontWeight: '700', color: colors.muted, flex: 1 },
  infoValue: { fontSize: 14, color: colors.ink, fontWeight: '600', flex: 1.5, textAlign: 'right' },
  paymentBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  paymentText: { fontSize: 12, fontWeight: '800', textTransform: 'capitalize' },
  attachment: {
    marginTop: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    padding: 12,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...softShadow,
  },
  attachmentPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  attachmentIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: colors.goldSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attachmentText: {
    flex: 1,
  },
  attachmentTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '900',
  },
  attachmentSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 26,
  },
  sheetHandle: {
    width: 46,
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.line,
    alignSelf: 'center',
    marginBottom: 18,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  sheetSub: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusList: {
    gap: 8,
  },
  statusOption: {
    minHeight: 54,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusOptionActive: {
    backgroundColor: colors.bg,
  },
  statusOptionPressed: {
    opacity: 0.86,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusOptionText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  statusOptionTextActive: {
    fontWeight: '900',
  },
  savingRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  savingText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  imageBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.96)',
    padding: 16,
  },
  imageTopBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  imageTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    flex: 1,
  },
  imageCloseBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  imageLoadingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  previewImage: {
    flex: 1,
    width: '100%',
  },
  skelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
});
