import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { useSidebarStore } from '../../store/sidebarStore';

export function MenuButton() {
  const { colors } = useTheme();
  const open = useSidebarStore((s) => s.open);

  return (
    <TouchableOpacity
      onPress={open}
      style={styles.btn}
      accessibilityRole="button"
      accessibilityLabel="Open menu"
    >
      <Ionicons name="menu" size={24} color={colors.text} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { padding: 4, minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
});
