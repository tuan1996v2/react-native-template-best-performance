import { useMemo } from 'react';
import { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { ThemeTokens, AppTheme } from './Colors';
import { useThemeStore } from '../store/useThemeStore';

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export const useStyles = <T extends NamedStyles<T>>(factory: (theme: AppTheme) => T): T => {
  const mode = useThemeStore(state => state.mode);

  return useMemo(() => {
    const theme = ThemeTokens[mode];
    return factory(theme);
  }, [mode, factory]);
};
