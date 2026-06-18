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

// Neutral foundation (backgrounds/text/borders) stays grayscale — that part
// works. But flattening primary/danger/warning/success to grayscale too read
// as flat and hurt status legibility (an overdue vaccine should look urgent
// at a glance). So: real, deliberate hues for the four semantic colors —
// a warm rose as the single brand/action accent, and true red/amber/green
// for status — while everything structural remains neutral.
export const lightColors: ThemeColors = {
  primary: '#D94B6A',
  primaryLight: '#FBEAEF',
  success: '#1F8A57',
  successLight: '#E6F3EC',
  warning: '#C2750C',
  warningLight: '#FBF0DF',
  danger: '#C8372E',
  dangerLight: '#FBEAE8',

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
  primary: '#F1839A',
  primaryLight: '#2E1C20',
  success: '#4FBF87',
  successLight: '#142A1F',
  warning: '#E4A23D',
  warningLight: '#2B2013',
  danger: '#E8736A',
  dangerLight: '#2E1B19',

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
