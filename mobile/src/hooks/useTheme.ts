import { useColorScheme } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import { lightColors, darkColors } from '../constants/colors';
import type { ThemeColors } from '../constants/colors';
import type { ThemeMode } from '../store/themeStore';

export type { ThemeColors };

export function useTheme() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const systemScheme = useColorScheme();

  const resolvedMode: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const colors = resolvedMode === 'dark' ? darkColors : lightColors;

  return { colors, mode, resolvedMode, setMode };
}

export type { ThemeMode };
