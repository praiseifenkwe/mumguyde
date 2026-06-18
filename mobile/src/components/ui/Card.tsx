import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const backgroundColors = {
    default: colors.surface,
    success: colors.successLight,
    warning: colors.warningLight,
    danger: colors.dangerLight,
  };

  return (
    <View style={[styles.card, { backgroundColor: backgroundColors[variant] }, style]}>
      {children}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
}
