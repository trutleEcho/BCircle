import { AppConfig, Theme } from '../types';
import { Platform } from 'react-native';

export const BRAND_DARK_GREEN = '#315B2E';
export const BRAND_LIGHT_GREEN = '#68C162';
export const BRAND_BG = '#F7FAF7';
export const BRAND_TEXT = '#1F2937';
export const BRAND_MUTED_TEXT = '#6B7280';
export const BRAND_BORDER = '#E5E7EB';
export const BRAND_CARD_BG = '#FFFFFF';

export type ThemeTokens = {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    mutedText: string;
    border: string;
    card: string;
    danger: string;
    info: string;
    warning: string;
    success: string;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  spacing: (n: number) => number;
  shadow: {
    card: object;
  };
};

export const createThemeFromConfig = (config?: AppConfig): ThemeTokens => {
  const t: Theme = config?.theme || {
    primaryColor: BRAND_DARK_GREEN,
    secondaryColor: BRAND_LIGHT_GREEN,
    backgroundColor: BRAND_BG,
    textColor: BRAND_TEXT,
  };

  return {
    colors: {
      primary: t.primaryColor,
      secondary: t.secondaryColor,
      background: t.backgroundColor,
      text: t.textColor,
      mutedText: BRAND_MUTED_TEXT,
      border: BRAND_BORDER,
      card: BRAND_CARD_BG,
      danger: '#EF4444',
      info: '#3B82F6',
      warning: '#F59E0B',
      success: '#16A34A',
    },
    radius: {
      sm: 6,
      md: 10,
      lg: 14,
      xl: 18,
    },
    spacing: (n: number) => 4 * n,
    shadow: {
      card: Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowOffset: { width: 0, height: 4 },
          shadowRadius: 8,
        },
        android: { elevation: 3 },
        default: {},
      }) as object,
    },
  };
};


