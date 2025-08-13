import React from 'react';
import { TextInput, StyleSheet, TextInputProps } from 'react-native';
import { createThemeFromConfig } from '../../utils/theme';
import { AppConfig } from '../../types';

type Props = TextInputProps & { config?: AppConfig | null };

export default function Input({ style, config, ...rest }: Props) {
  const t = createThemeFromConfig(config || undefined);
  const { colors, radius } = t;
  return (
    <TextInput
      placeholderTextColor="#9CA3AF"
      style={[styles.base, { borderColor: colors.primary, borderRadius: radius.md, backgroundColor: '#FFFFFF', color: colors.text }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
});


