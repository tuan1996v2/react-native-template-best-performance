import React, { ReactNode, useEffect } from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar, StyleSheet } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n/i18n';
import { ButtonSwitchTheme } from '@/components/portals/ButtonSwitchTheme';
import CustomAlert from '@/components/ui/alert/CustomAlert';
import ToastContainer from '@/components/ui/toast/ToastContainer';
import ChatToastContainer from '@/components/ui/toast/ChatToastContainer';
import GlobalLoadingComponent from '@/components/ui/loading/GlobalLoadingComponent';
import { setupFCM } from '@/firebase/fcmService';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ErrorBoundary from '@/libs/error-boundary';
import FpsHUD from '@/components/portals/FpsHUD';
import OfflineBanner from '@/components/portals/OfflineBanner';
import AppGateOverlay from '@/components/portals/AppGateOverlay';
import { PermissionModal, setPermissionModalRef } from '@/libs/permissions';
import logger from '@/utils/logger';
import { IS_DEV } from '@/env';

type Props = {
  children: ReactNode;
  onReady?: () => void;
};

const handleRenderError = (error: Error, stackTrace: string) => {
  logger.error('[ErrorBoundary] Unhandled render error', error, { stackTrace });
};

export default function AppProvider(props: Props) {
  useEffect(() => {
    StatusBar.setHidden(false);
    let unsubscribeFCM: (() => void) | undefined;
    let isMounted = true;

    setupFCM().then(cleanup => {
      if (!isMounted) {
        cleanup?.();
      } else {
        unsubscribeFCM = cleanup;
      }
    });

    return () => {
      isMounted = false;
      unsubscribeFCM?.();
    };
  }, []);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <KeyboardProvider>
        <GestureHandlerRootView style={styles.rootView}>
          <ErrorBoundary onError={handleRenderError}>
            <I18nextProvider i18n={i18n}>{props.children}</I18nextProvider>
          </ErrorBoundary>
          {__DEV__ || IS_DEV ? <FpsHUD /> : null}
          {__DEV__ || IS_DEV ? <ButtonSwitchTheme /> : null}
          <OfflineBanner />
          <AppGateOverlay />
          <GlobalLoadingComponent />
          <ToastContainer />
          <ChatToastContainer />
          <CustomAlert />
          <PermissionModal ref={setPermissionModalRef} />
        </GestureHandlerRootView>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootView: {
    flex: 1,
  },
});
