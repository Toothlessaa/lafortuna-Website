import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { supabase } from '../lib/supabase';
import { colors, radii, softShadow } from '../theme';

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

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const overlayBlurStyle = { backdropFilter: 'blur(12px)' } as object;

export default function HamburgerMenu() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.84, 344);

  async function handleSignOut() {
    setVisible(false);
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await supabase?.auth.signOut();
          router.replace('/login');
        },
      },
    ]);
  }

  function navigate(route: string) {
    setVisible(false);
    router.push(route);
  }

  return (
    <>
      <Pressable style={styles.hamburger} onPress={() => setVisible(true)} hitSlop={10}>
        <Ionicons name="menu-outline" size={24} color={colors.ink} />
      </Pressable>

      <Modal visible={visible} transparent animationType="none" onRequestClose={() => setVisible(false)}>
        <AnimatedPressable
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(160)}
          style={[styles.backdrop, overlayBlurStyle]}
          onPress={() => setVisible(false)}
        >
          <AnimatedPressable
            entering={SlideInLeft.duration(300).springify().damping(20)}
            exiting={SlideOutLeft.duration(180)}
            style={[styles.drawer, { width: drawerWidth }]}
            onPress={(e) => e.stopPropagation()}
          >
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
              <SignOutButton onPress={handleSignOut} />
            </View>
          </AnimatedPressable>
        </AnimatedPressable>
      </Modal>
    </>
  );
}

function DrawerItem({ link, active, onPress }: { link: LinkDef; active: boolean; onPress: () => void }) {
  const hover = useSharedValue(active ? 1 : 0);
  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(hover.value ? 2 : 0, { damping: 16, stiffness: 220 }) }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(active || hover.value ? 1.08 : 1, { damping: 12, stiffness: 260 }) }],
  }));

  return (
    <AnimatedPressable
      style={[styles.navItem, active && styles.navItemActive, rowStyle]}
      onHoverIn={() => { hover.value = 1; }}
      onHoverOut={() => { hover.value = active ? 1 : 0; }}
      onPressIn={() => { hover.value = 1; }}
      onPressOut={() => { hover.value = active ? 1 : 0; }}
      onPress={onPress}
    >
      {active ? <View style={styles.activeRail} /> : null}
      <Animated.View style={iconStyle}>
        <Ionicons name={link.icon} size={22} color={active ? '#946200' : colors.muted} />
      </Animated.View>
      <Text style={[styles.navText, active && styles.navTextActive]}>{link.label}</Text>
    </AnimatedPressable>
  );
}

function SignOutButton({ onPress }: { onPress: () => void }) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(scale.value, { damping: 12, stiffness: 260 }) }],
  }));

  return (
    <AnimatedPressable
      style={[styles.signOutItem, animatedStyle]}
      onHoverIn={() => { scale.value = 1.02; }}
      onHoverOut={() => { scale.value = 1; }}
      onPressIn={() => { scale.value = 0.98; }}
      onPressOut={() => { scale.value = 1; }}
      onPress={onPress}
    >
      <Ionicons name="log-out-outline" size={19} color={colors.danger} />
      <Text style={styles.signOutText}>Sign out</Text>
    </AnimatedPressable>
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
});
