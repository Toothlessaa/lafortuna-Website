import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { logout } from '../services/authService';
import { colors, radii, shadow, softShadow } from '../theme';

type LinkDef = {
  route: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const LINKS: LinkDef[] = [
  { route: '/dashboard', label: 'Dashboard', icon: 'grid-outline' },
  { route: '/revenue', label: 'Revenue', icon: 'cash-outline' },
  { route: '/population', label: 'Population', icon: 'people-outline' },
  { route: '/announcements', label: 'Announcements', icon: 'megaphone-outline' },
  { route: '/achievements', label: 'Achievements', icon: 'trophy-outline' },
  { route: '/requests', label: 'Requests', icon: 'document-text-outline' },
  { route: '/messages', label: 'Messages', icon: 'chatbubbles-outline' },
];

const overlayBlurStyle = { backdropFilter: 'blur(12px)' } as object;

export default function HamburgerMenu() {
  const [visible, setVisible] = useState(false);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.84, 344);

  function closeDrawer() {
    setVisible(false);
  }

  function requestSignOut() {
    setVisible(false);
    setConfirmingSignOut(true);
  }

  function closeConfirmModal() {
    if (signingOut) return;
    setConfirmingSignOut(false);
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await logout();
    router.replace('/login');
  }

  function navigate(route: string) {
    closeDrawer();
    router.push(route);
  }

  return (
    <>
      <Pressable style={styles.hamburger} onPress={() => setVisible(true)} hitSlop={10}>
        <Ionicons name="menu-outline" size={24} color={colors.ink} />
      </Pressable>

      <Modal visible={visible} transparent animationType="none" onRequestClose={closeDrawer}>
        <Pressable style={[styles.backdrop, overlayBlurStyle]} onPress={closeDrawer}>
          <Pressable style={[styles.drawer, { width: drawerWidth }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>LF</Text>
              </View>
              <View style={styles.profileText}>
                <Text style={styles.profileName}>La Fortuna Admin</Text>
                <View style={styles.roleBadge}>
                  <Ionicons name="shield-checkmark" size={13} color="#946200" />
                  <Text style={styles.roleText}>Authorized</Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.navSection}>
              {LINKS.map((link) => (
                <DrawerItem
                  key={link.route}
                  link={link}
                  active={pathname.startsWith(link.route)}
                  onPress={() => navigate(link.route)}
                />
              ))}
            </View>

            <View style={styles.drawerFooter}>
              <View style={styles.divider} />
              <SignOutButton onPress={requestSignOut} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={confirmingSignOut} transparent animationType="none" onRequestClose={closeConfirmModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeConfirmModal} disabled={signingOut}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalIcon}>
              <Ionicons name="log-out-outline" size={26} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Sign out?</Text>
            <Text style={styles.modalText}>You will be returned to the sign-in screen.</Text>
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalBtn, styles.modalCancel]}
                onPress={closeConfirmModal}
                disabled={signingOut}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalOk]}
                onPress={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalOkText}>Sign Out</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function DrawerItem({ link, active, onPress }: { link: LinkDef; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.navItem, active && styles.navItemActive]} onPress={onPress}>
      {active ? <View style={styles.activeRail} /> : null}
      <Ionicons name={link.icon} size={22} color={active ? '#946200' : colors.muted} />
      <Text style={[styles.navText, active && styles.navTextActive]}>{link.label}</Text>
    </Pressable>
  );
}

function SignOutButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.signOutItem} onPress={onPress}>
      <Ionicons name="log-out-outline" size={19} color={colors.danger} />
      <Text style={styles.signOutText}>Sign out</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hamburger: {
    position: 'absolute',
    top: 18,
    left: 18,
    zIndex: 100,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    ...softShadow,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.32)',
    justifyContent: 'flex-start',
  },
  drawer: {
    backgroundColor: colors.surface,
    height: '100%',
    paddingTop: 24,
    paddingHorizontal: 16,
    borderTopRightRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    ...softShadow,
  },
  profileCard: {
    borderRadius: radii.xl,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 20,
    backgroundColor: colors.navy,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: colors.gold,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: 7,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  roleText: {
    color: '#946200',
    fontSize: 11,
    fontWeight: '900',
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 16,
  },
  navSection: {
    gap: 6,
  },
  navItem: {
    position: 'relative',
    minHeight: 52,
    borderRadius: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navItemActive: {
    backgroundColor: colors.goldSoft,
  },
  activeRail: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 4,
    borderRadius: 99,
    backgroundColor: colors.gold,
  },
  navText: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navTextActive: {
    color: colors.ink,
    fontWeight: '900',
  },
  drawerFooter: {
    marginTop: 'auto',
    paddingBottom: 24,
  },
  signOutItem: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    ...shadow,
  },
  modalIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  modalText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    alignSelf: 'stretch',
  },
  modalBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modalCancelText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '900',
  },
  modalOk: {
    backgroundColor: colors.danger,
  },
  modalOkText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },
});
