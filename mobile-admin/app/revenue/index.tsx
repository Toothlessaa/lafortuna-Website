import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router } from 'expo-router';
import { supabase, orImagesBucket } from '../../src/lib/supabase';
import type { DocumentRequest, DocumentTypeRecord } from '../../src/types';
import { AppHeader, EmptyState, sharedStyles } from '../../src/components/ui';
import AnimatedEntry from '../../src/components/AnimatedEntry';
import Skeleton from '../../src/components/Skeleton';
import { colors, radii, shadow, softShadow } from '../../src/theme';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  landbank: 'Landbank',
};

export default function RevenueScreen() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [docTypes, setDocTypes] = useState<DocumentTypeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  const [orTarget, setOrTarget] = useState<DocumentRequest | null>(null);
  const [orUpdating, setOrUpdating] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [reqRes, typeRes] = await Promise.all([
      supabase.from('document_requests').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('document_types').select('*').order('sort_order', { ascending: true }),
    ]);
    if (reqRes.data) setRequests(reqRes.data as DocumentRequest[]);
    if (typeRes.data) setDocTypes(typeRes.data as DocumentTypeRecord[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const paidRequests = requests.filter((r) => r.payment_status === 'paid' && r.fee_amount != null);

  const filtered = paidRequests.filter((r) => {
    if (dateFrom && new Date(r.created_at) < new Date(dateFrom)) return false;
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      if (new Date(r.created_at) > end) return false;
    }
    if (filterType && r.document_type !== filterType) return false;
    if (filterMethod && r.payment_method !== filterMethod) return false;
    return true;
  });

  const totalRevenue = filtered.reduce((sum, r) => sum + (r.fee_amount ?? 0), 0);
  const pendingCount = requests.filter((r) => r.payment_status === 'pending_verification').length;

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function uploadOr(request: DocumentRequest, asset: ImagePicker.ImagePickerAsset) {
    if (!supabase) return;
    setOrUpdating(true);

    const ext = asset.fileName?.split('.').pop() ?? 'jpg';
    const filePath = `or-${request.id}-${Date.now()}.${ext}`;

    const response = await fetch(asset.uri);
    const blob = await response.blob();

    const { error: uploadError } = await supabase.storage.from(orImagesBucket).upload(filePath, blob, {
      contentType: asset.mimeType ?? 'image/jpeg',
    });

    if (uploadError) {
      Alert.alert('Upload failed', uploadError.message);
      setOrUpdating(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from(orImagesBucket).getPublicUrl(filePath);
    const orImageUrl = publicUrlData.publicUrl;

    const { error: updateError } = await supabase
      .from('document_requests')
      .update({ or_issued: true, or_image_url: orImageUrl })
      .eq('id', request.id);

    setOrUpdating(false);

    if (updateError) {
      Alert.alert('Update failed', updateError.message);
      return;
    }

    setRequests((items) =>
      items.map((item) =>
        item.id === request.id ? { ...item, or_issued: true, or_image_url: orImageUrl } : item,
      ),
    );
    Alert.alert('OR Issued', `Official Receipt marked as issued for ${request.full_name}.`);
  }

  async function pickFromCamera(request: DocumentRequest) {
    const permResult = await ImagePicker.getCameraPermissionsAsync();
    if (!permResult.granted) {
      const reqResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!reqResult.granted) {
        Alert.alert('Camera unavailable', 'Camera permission is needed to capture a photo.');
        setOrTarget(null);
        return;
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    });
    setOrTarget(null);
    if (result.canceled || !result.assets?.[0]) return;
    await uploadOr(request, result.assets[0]);
  }

  async function pickFromGallery(request: DocumentRequest) {
    setOrTarget(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;
    await uploadOr(request, result.assets[0]);
  }

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={sharedStyles.screen}>
          <AppHeader title="Revenue" subtitle="Loading financial data..." eyebrow="Finance" />
          <View style={sharedStyles.content}>
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} width="100%" height={80} borderRadius={16} style={{ marginBottom: 12 }} />)}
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
          title="Revenue"
          subtitle="Track document fee collections and issue official receipts."
          eyebrow="Finance"
        />

        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={sharedStyles.content}
        >
          <AnimatedEntry delay={0}>
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, { borderLeftColor: colors.gold }]}>
                <Text style={styles.summaryValue}>PHP {totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</Text>
                <Text style={styles.summaryLabel}>Total Revenue</Text>
              </View>
              <View style={[styles.summaryCard, { borderLeftColor: colors.success }]}>
                <Text style={styles.summaryValue}>{filtered.length}</Text>
                <Text style={styles.summaryLabel}>Paid Requests</Text>
              </View>
              <View style={[styles.summaryCard, { borderLeftColor: colors.info }]}>
                <Text style={styles.summaryValue}>{pendingCount}</Text>
                <Text style={styles.summaryLabel}>Pending Verify</Text>
              </View>
            </View>
          </AnimatedEntry>

          <AnimatedEntry delay={80}>
            <Pressable style={styles.filterBar} onPress={() => setShowFilterSheet(true)}>
              <Ionicons name="funnel-outline" size={18} color={colors.muted} />
              <Text style={styles.filterText}>
                {dateFrom || dateTo || filterType || filterMethod
                  ? 'Filters active'
                  : 'Filter by date, document type, or payment method'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.faint} />
            </Pressable>
          </AnimatedEntry>

          <AnimatedEntry delay={120}>
            <View style={styles.legendRow}>
              <Text style={styles.legendText}>{filtered.length} of {paidRequests.length} paid requests</Text>
            </View>
          </AnimatedEntry>

          {filtered.length === 0 ? (
            <EmptyState icon="cash-outline" title="No paid requests" subtitle="No paid requests match the current filters." />
          ) : (
            <FlatList
              scrollEnabled={false}
              data={filtered}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestName}>{item.full_name}</Text>
                      <Text style={styles.requestDoc}>{item.document_type}</Text>
                    </View>
                    <Text style={styles.requestFee}>PHP {item.fee_amount?.toFixed(2)}</Text>
                  </View>
                  <View style={styles.requestMeta}>
                    <Text style={styles.metaText}>{new Date(item.created_at).toLocaleDateString()}</Text>
                    <Text style={styles.metaText}>{PAYMENT_METHOD_LABELS[item.payment_method ?? ''] ?? item.payment_method ?? '—'}</Text>
                    {item.or_issued ? (
                      <View style={styles.orBadgeIssued}>
                        <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                        <Text style={styles.orBadgeIssuedText}>OR Issued</Text>
                      </View>
                    ) : (
                      <Pressable
                        style={styles.orBadgePending}
                        onPress={() => setOrTarget(item)}
                      >
                        <Ionicons name="camera-outline" size={12} color="#946200" />
                        <Text style={styles.orBadgePendingText}>Issue OR</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )}
            />
          )}
        </ScrollView>
      </View>

      <FilterSheet
        visible={showFilterSheet}
        dateFrom={dateFrom}
        dateTo={dateTo}
        filterType={filterType}
        filterMethod={filterMethod}
        docTypes={docTypes}
        onApply={(dFrom, dTo, fType, fMethod) => {
          setDateFrom(dFrom);
          setDateTo(dTo);
          setFilterType(fType);
          setFilterMethod(fMethod);
          setShowFilterSheet(false);
        }}
        onClose={() => setShowFilterSheet(false)}
      />

      <OrSourceModal
        request={orTarget}
        onCamera={(r) => { setOrTarget(null); void pickFromCamera(r); }}
        onGallery={(r) => { setOrTarget(null); void pickFromGallery(r); }}
        onClose={() => setOrTarget(null)}
      />

      <Modal visible={orUpdating} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.gold} />
          <Text style={styles.loadingText}>Uploading OR...</Text>
        </View>
      </Modal>
    </>
  );
}

function OrSourceModal({
  request,
  onCamera,
  onGallery,
  onClose,
}: {
  request: DocumentRequest | null;
  onCamera: (r: DocumentRequest) => void;
  onGallery: (r: DocumentRequest) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={!!request} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.orSourceSheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheetHandle} />
          <Text style={styles.orSourceTitle}>Capture Official Receipt</Text>
          <Text style={styles.orSourceSub}>Choose how to attach the OR image for {request?.full_name}.</Text>

          <Pressable
            style={({ pressed }) => [styles.orSourceBtn, pressed && { opacity: 0.8 }]}
            onPress={() => { if (request) onCamera(request); }}
          >
            <View style={[styles.orSourceIcon, { backgroundColor: colors.infoSoft }]}>
              <Ionicons name="camera" size={26} color={colors.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.orSourceBtnTitle}>Camera</Text>
              <Text style={styles.orSourceBtnSub}>Capture a photo of the official receipt</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.faint} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.orSourceBtn, pressed && { opacity: 0.8 }]}
            onPress={() => { if (request) onGallery(request); }}
          >
            <View style={[styles.orSourceIcon, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="images" size={26} color="#946200" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.orSourceBtnTitle}>Gallery</Text>
              <Text style={styles.orSourceBtnSub}>Choose an existing photo from your library</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.faint} />
          </Pressable>

          <Pressable style={styles.orSourceCancel} onPress={onClose}>
            <Text style={styles.orSourceCancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FilterSheet({
  visible,
  dateFrom,
  dateTo,
  filterType,
  filterMethod,
  docTypes,
  onApply,
  onClose,
}: {
  visible: boolean;
  dateFrom: string;
  dateTo: string;
  filterType: string;
  filterMethod: string;
  docTypes: DocumentTypeRecord[];
  onApply: (dFrom: string, dTo: string, fType: string, fMethod: string) => void;
  onClose: () => void;
}) {
  const [localFrom, setLocalFrom] = useState(dateFrom);
  const [localTo, setLocalTo] = useState(dateTo);
  const [localType, setLocalType] = useState(filterType);
  const [localMethod, setLocalMethod] = useState(filterMethod);

  useEffect(() => {
    setLocalFrom(dateFrom);
    setLocalTo(dateTo);
    setLocalType(filterType);
    setLocalMethod(filterMethod);
  }, [dateFrom, dateTo, filterType, filterMethod]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Filter Revenue</Text>

          <Text style={styles.fieldLabel}>Date From</Text>
          <View style={styles.fieldRow}>
            <Pressable style={styles.dateBtn} onPress={() => {
              const d = new Date();
              setLocalFrom(d.toISOString().slice(0, 10));
            }}>
              <Text style={styles.dateBtnText}>{localFrom || 'Set date'}</Text>
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>Date To</Text>
          <View style={styles.fieldRow}>
            <Pressable style={styles.dateBtn} onPress={() => {
              const d = new Date();
              setLocalTo(d.toISOString().slice(0, 10));
            }}>
              <Text style={styles.dateBtnText}>{localTo || 'Set date'}</Text>
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>Document Type</Text>
          <ScrollView horizontal style={styles.chipScroll}>
            <Chip label="All" active={!localType} onPress={() => setLocalType('')} />
            {docTypes.map((dt) => (
              <Chip key={dt.name} label={dt.name} active={localType === dt.name} onPress={() => setLocalType(dt.name)} />
            ))}
          </ScrollView>

          <Text style={styles.fieldLabel}>Payment Method</Text>
          <ScrollView horizontal style={styles.chipScroll}>
            <Chip label="All" active={!localMethod} onPress={() => setLocalMethod('')} />
            {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
              <Chip key={key} label={label} active={localMethod === key} onPress={() => setLocalMethod(key)} />
            ))}
          </ScrollView>

          <View style={styles.sheetActions}>
            <Pressable style={styles.sheetCancelBtn} onPress={onClose}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.sheetApplyBtn} onPress={() => onApply(localFrom, localTo, localType, localMethod)}>
              <Text style={styles.sheetApplyText}>Apply</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    minWidth: 140,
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
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    minHeight: 54,
    marginBottom: 12,
    ...softShadow,
  },
  filterText: {
    flex: 1,
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  legendText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  requestCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 10,
    ...softShadow,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  requestName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900',
  },
  requestDoc: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  requestFee: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '900',
  },
  requestMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  metaText: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: '700',
  },
  orBadgeIssued: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  orBadgeIssuedText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '900',
  },
  orBadgePending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  orBadgePendingText: {
    color: '#946200',
    fontSize: 11,
    fontWeight: '900',
  },
  sheetBackdrop: {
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
    paddingBottom: 32,
    maxHeight: '80%',
  },
  sheetHandle: {
    width: 46,
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.line,
    alignSelf: 'center',
    marginBottom: 18,
  },
  sheetTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 20,
  },
  fieldLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  dateBtnText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  chipScroll: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    minHeight: 38,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
  },
  chipText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  chipTextActive: {
    color: '#946200',
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  sheetCancelBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetCancelText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '900',
  },
  sheetApplyBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetApplyText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  orSourceSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 32,
  },
  orSourceTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  orSourceSub: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 20,
  },
  orSourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 10,
    minHeight: 76,
  },
  orSourceIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orSourceBtnTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900',
  },
  orSourceBtnSub: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  orSourceCancel: {
    alignSelf: 'center',
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  orSourceCancelText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '900',
  },
});
