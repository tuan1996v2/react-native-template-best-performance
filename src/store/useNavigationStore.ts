import { create } from 'zustand';
import type { ScreenName } from '@/navigation/types';
import logger from '@/utils/logger';

interface NavigationState {
  currentScreen: ScreenName | undefined;
  previousScreen: ScreenName | undefined;
  transitionTime: number;
  startTime: number;

  setStartTransition: () => void;
  setEndTransition: (screenName: ScreenName) => void;
}

export const useNavigationStore = create<NavigationState>(set => ({
  currentScreen: undefined,
  previousScreen: undefined,
  transitionTime: 0,
  startTime: 0,

  setStartTransition: () =>
    set({
      startTime: performance.now(),
    }),

  setEndTransition: screenName =>
    set(state => {
      const endTime = performance.now();
      const duration = state.startTime > 0 ? endTime - state.startTime : 0;
      logger.debug(`[PERF] Chuyển đến: ${screenName} | Thời gian: ${Math.round(duration)}ms`);

      return {
        previousScreen: state.currentScreen,
        currentScreen: screenName,
        transitionTime: Math.round(duration),
        startTime: 0,
      };
    }),
}));
