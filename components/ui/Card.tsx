import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { createThemeFromConfig } from '../../utils/theme';
import { AppConfig } from '../../types';

type Props = ViewProps & { config?: AppConfig | null };

export default function Card({ style, config, ...rest }: Props) {
  const t = createThemeFromConfig(config || undefined);
  const { colors, radius, shadow } = t;
  return (
    <View
      style={[styles.base, { backgroundColor: colors.card, borderRadius: radius.lg, borderColor: colors.border }, shadow.card, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    padding: 16,
    borderWidth: 1,
  },
});


