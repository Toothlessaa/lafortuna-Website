import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';

type Props = {
  children: ReactNode;
  delay?: number;
  duration?: number;
  style?: ViewStyle;
  slideUp?: boolean;
};

export default function AnimatedEntry({ children, delay = 0, duration = 400, style, slideUp = true }: Props) {
  return (
    <Animated.View
      entering={FadeInUp.delay(delay).duration(duration).springify().damping(slideUp ? 18 : 28)}
      layout={Layout.springify().damping(18)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
