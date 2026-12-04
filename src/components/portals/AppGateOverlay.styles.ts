import { StyleSheet } from 'react-native';
import type { AppTheme } from '@/theme/Colors';

export const createAppGateOverlayStyles = (theme: AppTheme) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFill,
      zIndex: 9999,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
