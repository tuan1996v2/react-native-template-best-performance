import { StyleSheet } from 'react-native';
import { fs, ms, s, vs } from '@/theme/Responsive';

export const createVideoScreenStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#000000',
    },
    video: {
      flex: 1,
      height: undefined,
      borderRadius: 0,
      borderWidth: 0,
    },
    topBar: {
      ...StyleSheet.absoluteFill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: s(16),
      paddingTop: vs(12),
      bottom: undefined,
    },
    actionsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
    },
    actionPill: {
      borderRadius: ms(20),
      overflow: 'hidden',
    },
    actionPillInner: {
      paddingHorizontal: s(12),
      paddingVertical: vs(8),
      borderRadius: ms(20),
    },
    actionPillText: {
      color: '#FFFFFF',
      fontSize: fs(12),
      fontWeight: '700',
    },
    closeButton: {
      width: s(38),
      height: s(38),
      borderRadius: ms(19),
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
