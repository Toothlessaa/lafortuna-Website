import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

type Props = {
  children: ReactNode;
  delay?: number;
  duration?: number;
  style?: ViewStyle;
  slideUp?: boolean;
};

export default function AnimatedEntry({ children, style }: Props) {
  return <View style={style}>{children}</View>;
}
