import React, { useCallback, useEffect, useMemo, useState, useRef, type ComponentRef } from 'react';
import useRenderLog from '@/hooks/useRenderLog';
import { Linking, Pressable, Text, View, ScrollView } from 'react-native';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppPress from '@/components/ui/appPress/AppPress';
import NavigationService from '../../navigation/NavigationService';
import { GlobalLoading } from '../../store/useLoadingStore';
import { useTranslation } from 'react-i18next';
import i18n, { changeAppLanguage } from '../../i18n/i18n';
import { useStyles } from '../../theme/useStyles';
import { getFCMTokenAndSendToServer } from '@/firebase/fcmService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showPermissionRationale, DEFAULT_RATIONALE_CONFIGS } from '@/libs/permissions';
import { s, vs } from '@/theme/Responsive';

import * as AppIcons from '@/assets/icon';

import createStyles from './HomeScreen.styles';
import { useAlertStore } from '@/components/ui/alert/useAlertStore';
import { BUILD_VERSION, IS_DEV, PRIVACY_POLICY_URL } from '@/env';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';

// ─── TYPES ────────────────────────────────────────────────────
interface BentoCardProps {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badge?: string;
  color: string;
  onPress: () => void;
}

// ─── BENTO CARD COMPONENT ────────────────────────────────────
const BentoCard = React.memo(
  ({ title, subtitle, icon: Icon, badge, color, onPress }: BentoCardProps) => {
    useRenderLog(`BentoCard[${title}]`);
    const styles = useStyles(createStyles);
    const iconBgStyle = useMemo(() => ({ backgroundColor: color + '15' }), [color]);
    const badgeBgStyle = useMemo(() => ({ backgroundColor: color + '15' }), [color]);
    const badgeTextStyle = useMemo(() => ({ color }), [color]);

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.bentoCard, pressed && styles.bentoCardPressed]}>
        <View style={styles.cardTopRow}>
          <View style={[styles.iconBox, iconBgStyle]}>
            <Icon fill={color} width={s(20)} height={s(20)} />
          </View>
          {Boolean(badge) && (
            <View style={[styles.badgeBox, badgeBgStyle]}>
              <Text style={[styles.badgeText, badgeTextStyle]}>{badge}</Text>
            </View>
          )}
        </View>
        <View>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </Pressable>
    );
  },
);

const HomeScreen = () => {
  useRenderLog('HomeScreen');
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const showToast = useAlertStore(state => state.showToast);
  const showAlert = useAlertStore(state => state.showAlert);

  const mode = useThemeStore(state => state.mode);
  const themePreference = useThemeStore(state => state.themePreference);
  const setThemePreference = useThemeStore(state => state.setThemePreference);
  const theme = ThemeTokens[mode];

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [triggerCrash, setTriggerCrash] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    getFCMTokenAndSendToServer();
  }, []);

  const handleNavigateToLogin = useCallback(() => {
    NavigationService.navigate('LoginScreen');
  }, []);

  // @module:social-feed:start
  const handleNavigateToDetail = useCallback(() => {
    NavigationService.navigate('DetailScreen', { productId: 123 });
  }, []);
  // @module:social-feed:end

  // @module:swipeable:start
  const handleNavigateToSwipeable = useCallback(() => {
    NavigationService.navigate('SwipeableScreen');
  }, []);
  // @module:swipeable:end

  const showModal = useCallback(() => {
    NavigationService.navigate('MyModalScreen');
  }, []);

  const handleNavigateToFlightRecorder = useCallback(() => {
    NavigationService.navigate('FlightRecorderScreen');
  }, []);

  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (secretTapTimerRef.current) {
        clearTimeout(secretTapTimerRef.current);
      }
    },
    [],
  );

  const handleSecretVersionTap = useCallback(() => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) {
      clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 5) {
      secretTapCountRef.current = 0;
      NavigationService.navigate('FlightRecorderScreen');
      return;
    }
    secretTapTimerRef.current = setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 3000);
  }, []);

  // @module:register-form:start
  const goToRegister = useCallback(() => {
    NavigationService.navigate('RegisterScreen');
  }, []);
  // @module:register-form:end

  // @module:camera:start
  const handleNavigateToCamera = useCallback(() => {
    NavigationService.navigate('CameraScreen');
  }, []);

  const handleNavigateToVideoPlayer = useCallback(() => {
    NavigationService.navigate('VideoScreen', {
      videoURL: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    });
  }, []);
  // @module:camera:end

  // @module:qr-scan:start
  const handleNavigateToQrScanScreen = useCallback(() => {
    NavigationService.navigate('QrScanScreen');
  }, []);
  // @module:qr-scan:end

  // @module:otp:start
  const handleNavigateToOtp = useCallback(() => {
    NavigationService.navigate('OtpDemoScreen');
  }, []);
  // @module:otp:end

  // @module:network-simulator:start
  const handleNavigateToNetworkSimulator = useCallback(() => {
    NavigationService.navigate('NetworkSimulatorScreen');
  }, []);
  // @module:network-simulator:end

  // @module:chat:start
  const handleNavigateToChatSimulator = useCallback(() => {
    NavigationService.navigate('ChatSimulatorScreen');
  }, []);
  // @module:chat:end

  // @module:component-gallery:start
  const handleNavigateToGallery = useCallback(() => {
    NavigationService.navigate('ComponentGalleryScreen');
  }, []);
  // @module:component-gallery:end

  const handleShowLoading = useCallback(() => {
    GlobalLoading.show(t('home.actions.saving_data'));
    setTimeout(() => {
      GlobalLoading.hide();
    }, 2000);
  }, [t]);

  const handleShowAlert = useCallback(() => {
    showAlert({
      title: t('home.actions.delete_chat_title'),
      content: t('home.actions.delete_chat_confirm'),
      buttons: [
        { text: t('common.cancel'), style: 'cancel', onPress: () => {} },
        {
          text: t('home.actions.delete_now'),
          style: 'destructive',
          onPress: () => showToast(t('home.actions.deleted_success'), 'success'),
        },
      ],
    });
  }, [showAlert, showToast, t]);

  const handleChangeLanguage = useCallback(() => {
    const newLang = i18n.language === 'en' ? 'vi' : 'en';
    changeAppLanguage(newLang);
    showToast(
      newLang === 'en' ? t('home.actions.switched_to_en') : t('home.actions.switched_to_vi'),
      'success',
    );
  }, [showToast, t]);

  const handleToggleTheme = useCallback(() => {
    let nextPref: 'light' | 'dark' | 'system';
    let message: string;

    if (themePreference === 'light') {
      nextPref = 'dark';
      message = 'Đã chuyển sang Dark Mode';
    } else if (themePreference === 'dark') {
      nextPref = 'system';
      message = 'Đã chuyển sang Auto (Theo hệ thống)';
    } else {
      nextPref = 'light';
      message = 'Đã chuyển sang Light Mode';
    }

    setThemePreference(nextPref);
    showToast(message, 'success');
  }, [themePreference, setThemePreference, showToast]);

  const handleShowToast = useCallback(() => {
    showToast(t('home.actions.welcome_back'), 'success');
  }, [showToast, t]);

  const handleTriggerCrash = useCallback(() => {
    setTriggerCrash(true);
  }, []);

  const handleTestPermission = useCallback(() => {
    showPermissionRationale(DEFAULT_RATIONALE_CONFIGS.camera, () => {
      showToast('Đã được người dùng phê duyệt quyền Camera!', 'success');
    });
  }, [showToast]);

  const handleOpenPrivacyPolicy = useCallback(() => {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() => {});
  }, []);

  const headerPaddingStyle = useMemo(() => ({ paddingTop: insets.top + vs(8) }), [insets.top]);

  if (triggerCrash) {
    throw new Error('Test crash kích nổ bởi Error Boundary trong HomeScreen!');
  }

  return (
    <AppScreen edges={[]} backgroundColor={theme.background} statusBarStyle="dark-content">
      <View style={styles.root}>
        {/* Modern Minimalist Header */}
        <View style={[styles.headerContainer, headerPaddingStyle]}>
          <View style={styles.headerLeft}>
            <View style={styles.headerBrandRow}>
              <Text style={styles.headerTitle}>Best Performance</Text>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Ready</Text>
              </View>
            </View>
            <Text style={styles.headerSubtitle}>React Native 0.88+ • New Architecture</Text>
          </View>

          <View style={styles.headerActions}>
            <AppPress
              onPress={handleChangeLanguage}
              style={styles.actionButton}
              rippleColor={theme.primary + '33'}>
              <Text style={styles.actionButtonText}>{i18n.language === 'en' ? 'EN' : 'VI'}</Text>
            </AppPress>

            <AppPress
              onPress={handleToggleTheme}
              style={styles.themeActionButton}
              rippleColor={theme.primary + '33'}>
              <AppIcons.IconTheme width={s(15)} height={s(15)} fill={theme.text} />
              <Text style={styles.themeBadgeText}>
                {themePreference === 'system'
                  ? 'AUTO'
                  : themePreference === 'dark'
                  ? 'DARK'
                  : 'LIGHT'}
              </Text>
            </AppPress>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scrollview}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Tech Specs & Architecture Bar */}
          <View style={styles.specsContainer}>
            <View style={styles.specItem}>
              <Text style={styles.specValue}>0.88+</Text>
              <Text style={styles.specLabel}>Fabric</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>Reanimated 4</Text>
              <Text style={styles.specLabel}>Worklets</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>Zustand 5</Text>
              <Text style={styles.specLabel}>Granular</Text>
            </View>
            <View style={styles.specDivider} />
            <View style={styles.specItem}>
              <Text style={styles.specValue}>FlashList 2</Text>
              <Text style={styles.specLabel}>120 FPS</Text>
            </View>
          </View>

          {/* 1. DevTools & Profiling */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.devtools')}</Text>
            </View>
            <View style={styles.grid}>
              <BentoCard
                title="Auth Feature"
                subtitle="Feature-Sliced + Secure MMKV"
                icon={AppIcons.IconRegister}
                badge="Super App"
                color={theme.mode === 'light' ? '#6366F1' : '#818CF8'}
                onPress={handleNavigateToLogin}
              />
              {/* @module:network-simulator:start */}
              <BentoCard
                title={t('home.features.network.title')}
                subtitle={t('home.features.network.subtitle')}
                icon={AppIcons.IconNetwork}
                badge="DevTools"
                color={theme.mode === 'light' ? '#0EA5E9' : '#38BDF8'}
                onPress={handleNavigateToNetworkSimulator}
              />
              {/* @module:network-simulator:end */}
              {__DEV__ || IS_DEV ? (
                <BentoCard
                  title={t('home.features.flight_recorder.title')}
                  subtitle={t('home.features.flight_recorder.subtitle')}
                  icon={AppIcons.IconLoading}
                  badge="Crash Logs"
                  color={theme.mode === 'light' ? '#059669' : '#34D399'}
                  onPress={handleNavigateToFlightRecorder}
                />
              ) : null}
              <BentoCard
                title="Error Boundary"
                subtitle="Kích nổ crash test render JS"
                icon={AppIcons.IconAlert}
                badge="Recovery"
                color={theme.mode === 'light' ? '#EF4444' : '#F87171'}
                onPress={handleTriggerCrash}
              />
              <BentoCard
                title="Hộp thoại Xin Quyền"
                subtitle="Mở Rationale Modal chuẩn UX"
                icon={AppIcons.IconNotification}
                badge="Rationale"
                color={theme.mode === 'light' ? '#10B981' : '#34D399'}
                onPress={handleTestPermission}
              />
              {/* @module:swipeable:start */}
              <BentoCard
                title={t('home.features.swipe.title')}
                subtitle={t('home.features.swipe.subtitle')}
                icon={AppIcons.IconMore}
                badge="Gesture"
                color={theme.mode === 'light' ? '#8B5CF6' : '#A78BFA'}
                onPress={handleNavigateToSwipeable}
              />
              {/* @module:swipeable:end */}
            </View>
          </View>

          {/* 2. High Performance Demos */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.performance')}</Text>
            </View>
            <View style={styles.grid}>
              {/* @module:social-feed:start */}
              <BentoCard
                title={t('home.features.social_feed.title')}
                subtitle={t('home.features.social_feed.subtitle')}
                icon={AppIcons.IconSocial}
                badge="120 FPS"
                color={theme.mode === 'light' ? '#6366F1' : '#818CF8'}
                onPress={handleNavigateToDetail}
              />
              {/* @module:social-feed:end */}
              {/* @module:otp:start */}
              <BentoCard
                title={t('home.features.otp.title')}
                subtitle={t('home.features.otp.subtitle')}
                icon={AppIcons.IconRegister}
                badge="Zero Lag"
                color={theme.mode === 'light' ? '#4F46E5' : '#818CF8'}
                onPress={handleNavigateToOtp}
              />
              {/* @module:otp:end */}
              {/* @module:chat:start */}
              <BentoCard
                title={t('home.features.chat_simulator.title')}
                subtitle={t('home.features.chat_simulator.subtitle')}
                icon={AppIcons.IconComment}
                badge="Queue"
                color={theme.mode === 'light' ? '#2563EB' : '#60A5FA'}
                onPress={handleNavigateToChatSimulator}
              />
              {/* @module:chat:end */}
              {/* @module:register-form:start */}
              <BentoCard
                title={t('home.features.register.title')}
                subtitle={t('home.features.register.subtitle')}
                icon={AppIcons.IconRegister}
                badge="Keyboard"
                color={theme.mode === 'light' ? '#EC4899' : '#F472B6'}
                onPress={goToRegister}
              />
              {/* @module:register-form:end */}
            </View>
          </View>

          {/* 3. Native & Hardware */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.hardware')}</Text>
            </View>
            <View style={styles.grid}>
              {/* @module:camera:start */}
              <BentoCard
                title={t('home.features.camera.title')}
                subtitle={t('home.features.camera.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Expo Cam"
                color={theme.mode === 'light' ? '#F43F5E' : '#FB7185'}
                onPress={handleNavigateToCamera}
              />
              <BentoCard
                title={t('home.features.video.title')}
                subtitle={t('home.features.video.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Nitro v7"
                color={theme.mode === 'light' ? '#7C3AED' : '#A78BFA'}
                onPress={handleNavigateToVideoPlayer}
              />
              {/* @module:camera:end */}
              {/* @module:qr-scan:start */}
              <BentoCard
                title={t('home.features.qr.title')}
                subtitle={t('home.features.qr.subtitle')}
                icon={AppIcons.IconCamera}
                badge="Scanner"
                color={theme.mode === 'light' ? '#06B6D4' : '#22D3EE'}
                onPress={handleNavigateToQrScanScreen}
              />
              {/* @module:qr-scan:end */}
            </View>
          </View>

          {/* 4. UI Kit & Core Feedback */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.categories.uikit')}</Text>
            </View>
            <View style={styles.grid}>
              <BentoCard
                title={t('home.features.modal.title')}
                subtitle={t('home.features.modal.subtitle')}
                icon={AppIcons.IconModal}
                badge="Sheet"
                color={theme.mode === 'light' ? '#A855F7' : '#C084FC'}
                onPress={showModal}
              />
              <BentoCard
                title={t('home.features.alert.title')}
                subtitle={t('home.features.alert.subtitle')}
                icon={AppIcons.IconAlert}
                badge="Alert"
                color={theme.mode === 'light' ? '#F59E0B' : '#FBBF24'}
                onPress={handleShowAlert}
              />
              <BentoCard
                title={t('home.features.notification.title')}
                subtitle={t('home.features.notification.subtitle')}
                icon={AppIcons.IconNotification}
                badge="Toast"
                color={theme.mode === 'light' ? '#3B82F6' : '#60A5FA'}
                onPress={handleShowToast}
              />
              <BentoCard
                title={t('home.features.loading.title')}
                subtitle={t('home.features.loading.subtitle')}
                icon={AppIcons.IconLoading}
                badge="Loading"
                color={theme.mode === 'light' ? '#10B981' : '#34D399'}
                onPress={handleShowLoading}
              />
              {/* @module:component-gallery:start */}
              <BentoCard
                title={t('home.features.gallery.title')}
                subtitle={t('home.features.gallery.subtitle')}
                icon={AppIcons.IconMore}
                badge="All UI"
                color={theme.mode === 'light' ? '#EC4899' : '#F472B6'}
                onPress={handleNavigateToGallery}
              />
              {/* @module:component-gallery:end */}
            </View>
          </View>

          {/* Footer Info (5-tap opens Flight Recorder even in Production) */}
          <View style={styles.footerInfo}>
            <Pressable onPress={handleSecretVersionTap}>
              <Text style={styles.footerText}>
                {t('common.version', { version: BUILD_VERSION })}
              </Text>
            </Pressable>
            <Pressable onPress={handleOpenPrivacyPolicy} style={styles.privacyLinkButton}>
              <Text style={styles.privacyLinkText}>{t('common.privacy_policy')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </AppScreen>
  );
};

export default React.memo(HomeScreen);
