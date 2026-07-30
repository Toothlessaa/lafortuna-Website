import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, softShadow } from '../theme';

type TabDef = {
  route: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  activePattern: string;
};

const TABS: TabDef[] = [
  { route: '/dashboard', label: 'Home', icon: 'grid-outline', activeIcon: 'grid', activePattern: '/dashboard' },
  { route: '/announcements', label: 'Announce', icon: 'megaphone-outline', activeIcon: 'megaphone', activePattern: '/announcements' },
  { route: '/achievements', label: 'Achieve', icon: 'trophy-outline', activeIcon: 'trophy', activePattern: '/achievements' },
  { route: '/requests', label: 'Requests', icon: 'document-text-outline', activeIcon: 'document-text', activePattern: '/requests' },
  { route: '/revenue', label: 'Revenue', icon: 'cash-outline', activeIcon: 'cash', activePattern: '/revenue' },
];

export const BOTTOM_BAR_HEIGHT = 104;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const glassBlurStyle = { backdropFilter: 'blur(14px)' } as object;

export default function BottomTabBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 14) }]}> 
      <View style={[styles.container, glassBlurStyle]}>
        {TABS.map((tab) => {
          const isActive = pathname.startsWith(tab.activePattern);
          return <TabItem key={tab.route} tab={tab} active={isActive} />;
        })}
      </View>
    </View>
  );
}

function TabItem({ tab, active }: { tab: TabDef; active: boolean }) {
  const scale = useSharedValue(active ? 1.04 : 1);
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(scale.value, { damping: 10, stiffness: 260 }) }],
  }));

  return (
    <AnimatedPressable
      style={styles.tab}
      onPressIn={() => { scale.value = 1.14; }}
      onPressOut={() => { scale.value = active ? 1.04 : 1; }}
      onHoverIn={() => { scale.value = 1.08; }}
      onHoverOut={() => { scale.value = active ? 1.04 : 1; }}
      onPress={() => router.push(tab.route)}
    >
      <Animated.View layout={Layout.springify().damping(16)} style={[styles.mark, active && styles.markActive]}>
        <Animated.View style={iconStyle}>
          <Ionicons name={active ? tab.activeIcon : tab.icon} size={23} color={active ? '#946200' : colors.faint} />
        </Animated.View>
      </Animated.View>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>{tab.label}</Text>
      {active ? <Animated.View layout={Layout.springify().damping(16)} style={styles.activeUnderline} /> : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
  },
  container: {
    minHeight: 76,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.92)',
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...softShadow,
  },
  tab: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 22,
  },
  mark: {
    width: 40,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markActive: {
    backgroundColor: colors.goldSoft,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.muted,
    letterSpacing: -0.1,
  },
  tabLabelActive: {
    color: colors.ink,
    fontWeight: '900',
  },
  activeUnderline: {
    width: 18,
    height: 3,
    borderRadius: 99,
    backgroundColor: colors.gold,
    marginTop: 1,
  },
});
