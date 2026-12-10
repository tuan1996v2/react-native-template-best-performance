import React, { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { StaticScreenProps } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/alert/useAlertStore';
import AppText from '@/components/ui/appText/AppText';
import AppVideoPlayer, { type AppVideoPlayerRef } from '@/components/ui/appVideo/AppVideoPlayer';
import { BlurContainer } from '@/components/ui/blurContainer/BlurContainer';
import NavigationService from '@/navigation/NavigationService';
import { useStyles } from '@/theme/useStyles';
import { useSafeAreaPadding } from '../hooks/useSafeAreaPadding';
import { CloseIcon } from '../icons/CloseIcon';
import { createVideoScreenStyles } from './VideoScreen.styles';

type Props = StaticScreenProps<{
  videoURL: string;
}>;

const PLAYBACK_RATES = [1, 1.25, 1.5, 2, 0.5] as const;

export function VideoScreen({
  route: {
    params: { videoURL },
  },
}: Props) {
  const { t } = useTranslation();
  const styles = useStyles(createVideoScreenStyles);
  const safePadding = useSafeAreaPadding();
  const videoRef = useRef<AppVideoPlayerRef>(null);

  const [muted, setMuted] = useState(false);
  const [rateIndex, setRateIndex] = useState(0);

  const playbackRate = PLAYBACK_RATES[rateIndex] ?? 1;

  const handleToggleMute = useCallback(() => {
    setMuted(prev => !prev);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setRateIndex(prev => (prev + 1) % PLAYBACK_RATES.length);
  }, []);

  const handleEnterPiP = useCallback(() => {
    try {
      videoRef.current?.enterPictureInPicture();
    } catch {
      toast.warning(t('video.pip_unsupported'));
    }
  }, [t]);

  const handleClose = useCallback(() => {
    NavigationService.back();
  }, []);

  return (
    <View style={[styles.container, safePadding]}>
      <AppVideoPlayer
        ref={videoRef}
        source={videoURL}
        autoPlay
        loop
        muted={muted}
        rate={playbackRate}
        controls
        keepScreenAwake
        pictureInPicture
        fullscreenAutorotate
        ignoreSilentSwitchMode="ignore"
        pauseOnBlur
        pauseOnBackground
        style={styles.video}
      />

      {/* Top quick actions + Close */}
      <View style={[styles.topBar, safePadding]} pointerEvents="box-none">
        <View style={styles.actionsGroup}>
          <Pressable
            onPress={handleCycleSpeed}
            style={styles.actionPill}
            accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                {playbackRate}x
              </AppText>
            </BlurContainer>
          </Pressable>

          <Pressable
            onPress={handleToggleMute}
            style={styles.actionPill}
            accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                {muted ? t('video.unmute') : t('video.mute')}
              </AppText>
            </BlurContainer>
          </Pressable>

          <Pressable onPress={handleEnterPiP} style={styles.actionPill} accessibilityRole="button">
            <BlurContainer tint="dark" intensity={55} style={styles.actionPillInner}>
              <AppText variant="caption" style={styles.actionPillText}>
                PiP
              </AppText>
            </BlurContainer>
          </Pressable>
        </View>

        <Pressable
          style={styles.closeButton}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}>
          <CloseIcon size={24} />
        </Pressable>
      </View>
    </View>
  );
}
