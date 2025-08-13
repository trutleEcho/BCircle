import React from 'react';
import { TouchableOpacity, Text, StyleSheet, GestureResponderEvent, ViewStyle, TextStyle } from 'react-native';
import { createThemeFromConfig } from '../../utils/theme';
import { AppConfig } from '../../types';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  title: string;
  onPress?: (e: GestureResponderEvent) => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
  disabled?: boolean;
  variant?: Variant;
  icon?: React.ReactNode;
  config?: AppConfig | null;
};

export default function Button({ title, onPress, style, textStyle, disabled, variant = 'primary',icon, config }: Props) {
  const t = createThemeFromConfig(config || undefined);
  const { colors, radius } = t;

  const backgroundByVariant: Record<Variant, string> = {
    primary: colors.primary,
    secondary: colors.secondary,
    ghost: 'transparent',
    danger: colors.danger,
  };

  const textColorByVariant: Record<Variant, string> = {
    primary: '#FFFFFF',
    secondary: '#FFFFFF',
    ghost: colors.text,
    danger: '#FFFFFF',
  };

  const btnStyle = [
    styles.base,
    { backgroundColor: backgroundByVariant[variant], borderRadius: radius.md, borderColor: variant === 'ghost' ? colors.border : 'transparent', borderWidth: variant === 'ghost' ? 1 : 0, opacity: disabled ? 0.6 : 1},
    style,
  ];

  const txtStyle = [styles.text, { color: textColorByVariant[variant] }, textStyle];

  return (
    <TouchableOpacity style={btnStyle} onPress={onPress} disabled={disabled}>
      {icon}
      <Text style={txtStyle}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'flex-start', // ✅ content-based width
  },
  text: {
    fontWeight: '700',
  },
});



