export interface ThemeColors {
  primary: string;
  primaryLight: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  danger: string;
  dangerLight: string;

  text: string;
  textSecondary: string;
  textLight: string;

  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderLight: string;

  black: string;
  white: string;
}

// Pure grayscale — white, black, and grays only. No hue anywhere, including
// in status colors. Danger/warning/success are differentiated purely by how
// dark/light they are: danger is the strongest (most contrast against the
// background, since that's what draws the eye first), success is the most
// muted, warning sits between. Icon shape carries the rest of the meaning.
export const lightColors: ThemeColors = {
  primary: '#262626',
  primaryLight: '#F0F0F0',
  success: '#737373',
  successLight: '#F5F5F5',
  warning: '#525252',
  warningLight: '#EDEDED',
  danger: '#171717',
  dangerLight: '#E5E5E5',

  text: '#171717',
  textSecondary: '#525252',
  textLight: '#A3A3A3',

  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E5E5E5',
  borderLight: '#F0F0F0',

  black: '#000000',
  white: '#FFFFFF',
};

export const darkColors: ThemeColors = {
  primary: '#E5E5E5',
  primaryLight: '#262626',
  success: '#737373',
  successLight: '#1F1F1F',
  warning: '#A3A3A3',
  warningLight: '#262626',
  danger: '#F5F5F5',
  dangerLight: '#2E2E2E',

  text: '#F5F5F5',
  textSecondary: '#A3A3A3',
  textLight: '#737373',

  background: '#0A0A0A',
  surface: '#171717',
  surfaceElevated: '#1F1F1F',
  border: '#2E2E2E',
  borderLight: '#262626',

  black: '#000000',
  white: '#FFFFFF',
};
