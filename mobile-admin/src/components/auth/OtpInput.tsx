import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors } from '../../constants/colors';
import { radii, spacing } from '../../constants/spacing';

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
};

const DIGIT_COUNT = 6;

export default function OtpInput({ value, onChange, disabled = false }: OtpInputProps) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputsRef = useRef<Array<TextInput | null>>([]);

  const digits = Array.from({ length: DIGIT_COUNT }, (_, i) => value[i] ?? '');

  function handleChange(text: string, index: number) {
    const clean = text.replace(/\D/g, '');
    if (clean.length > 1) {
      onChange(clean.slice(0, DIGIT_COUNT));
      inputsRef.current[Math.min(clean.length, DIGIT_COUNT - 1)]?.focus();
      return;
    }
    const next = value.split('');
    next[index] = clean;
    const joined = next.join('').slice(0, DIGIT_COUNT);
    onChange(joined);
    if (clean && index < DIGIT_COUNT - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyPress(key: string, index: number) {
    if (key === 'Backspace' && !value[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  return (
    <View style={styles.row}>
      {digits.map((digit, index) => (
        <Pressable key={index} onPress={() => inputsRef.current[index]?.focus()}>
          <TextInput
            ref={(el) => { inputsRef.current[index] = el; }}
            accessibilityLabel={`Digit ${index + 1} of ${DIGIT_COUNT}`}
            value={digit}
            onChangeText={(text) => handleChange(text, index)}
            onKeyPress={(event) => handleKeyPress(event.nativeEvent.key, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(null)}
            keyboardType="number-pad"
            maxLength={index === 0 ? DIGIT_COUNT : 1}
            editable={!disabled}
            style={[
              styles.box,
              focusedIndex === index && styles.boxFocused,
              Boolean(digit) && styles.boxFilled,
            ]}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  box: {
    width: 48,
    height: 58,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  boxFocused: {
    borderColor: colors.primary,
  },
  boxFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
});
