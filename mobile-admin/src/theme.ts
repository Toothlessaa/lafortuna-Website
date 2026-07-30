export const colors = {
  ink: '#0F172A',
  navy: '#0F172A',
  navy2: '#1E293B',
  gold: '#D4A017',
  goldSoft: '#FFF4CC',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSoft: '#F8FAFC',
  line: '#E2E8F0',
  muted: '#64758B',
  faint: '#93A4B8',
  danger: '#B42318',
  dangerSoft: '#FEE4E2',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  violet: '#6941C6',
  violetSoft: '#E9D7FE',
} as const;

export const radii = {
  sm: 12,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

export const layout = {
  maxWidth: 980,
  narrowWidth: 620,
} as const;

export const shadow = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 16 },
  shadowOpacity: 0.06,
  shadowRadius: 28,
  elevation: 5,
} as const;

export const softShadow = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.04,
  shadowRadius: 22,
  elevation: 3,
} as const;
