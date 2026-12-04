import React, { useState, memo, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ImageSourcePropType,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
  ImageResizeMode,
} from 'react-native';
import {
  Image as ExpoImage,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps as ExpoImageProps,
  type ImageSource,
} from 'expo-image';
import AppSkeleton from '../skeleton/AppSkeleton';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { useStyles } from '@/theme/useStyles';
import { createStyles } from './AppImage.style';

type AppImageSource = ImageSourcePropType | ImageSource | string;

export interface AppImageProps
  extends Omit<
    ExpoImageProps,
    'source' | 'style' | 'placeholder' | 'onLoad' | 'onError' | 'resizeMode'
  > {
  source?: AppImageSource;
  thumbnailSource?: AppImageSource;
  loadingSource?: AppImageSource;
  errorSource?: AppImageSource;
  errorText?: string;
  showIconLoading?: boolean;
  animationDuration?: number;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ViewStyle>;
  onLoad?: (event: ImageLoadEventData) => void;
  onError?: (event: ImageErrorEventData) => void;
}

const mapResizeModeToContentFit = (resizeMode?: ImageResizeMode): ImageContentFit => {
  switch (resizeMode) {
    case 'contain':
      return 'contain';
    case 'stretch':
      return 'fill';
    case 'center':
      return 'none';
    case 'cover':
    default:
      return 'cover';
  }
};

const toExpoSource = (source?: AppImageSource): ExpoImageProps['source'] => {
  if (!source) return undefined;
  if (typeof source === 'string' || typeof source === 'number') return source;
  if (Array.isArray(source)) {
    const first = source[0];
    return first?.uri ? { uri: first.uri } : undefined;
  }
  return source as ImageSource;
};

const getStableSourceKey = (source?: AppImageSource): string | number | undefined => {
  if (!source) return undefined;
  if (typeof source === 'string' || typeof source === 'number') return source;
  if (Array.isArray(source)) {
    const first = source[0];
    return typeof first === 'object' && first && 'uri' in first ? first.uri : undefined;
  }
  if (typeof source === 'object' && 'uri' in source) {
    return source.uri;
  }
  return undefined;
};

const AppImage: React.FC<AppImageProps> = ({
  source,
  thumbnailSource,
  loadingSource,
  errorSource,
  errorText = 'Ảnh bị lỗi',
  style,
  showIconLoading,
  animationDuration = 300,
  resizeMode = 'cover',
  contentFit,
  cachePolicy = 'memory-disk',
  recyclingKey,
  onLoad,
  onError,
  ...rest
}) => {
  const styles = useStyles(createStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const sourceKey = getStableSourceKey(source);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);

  // Reset trạng thái dựa trên sourceKey ổn định (tránh flash khi parent truyền inline { uri })
  useEffect(() => {
    setIsLoaded(false);
    setIsError(false);
  }, [sourceKey]);

  const resolvedContentFit = contentFit ?? mapResizeModeToContentFit(resizeMode);

  const finalSource = useMemo(
    () => toExpoSource(isError && errorSource ? errorSource : source),
    [source, isError, errorSource],
  );
  const resolvedLoadingSource = useMemo(() => toExpoSource(loadingSource), [loadingSource]);
  const resolvedThumbnailSource = useMemo(() => toExpoSource(thumbnailSource), [thumbnailSource]);

  const handleLoad = useCallback(
    (e: ImageLoadEventData) => {
      setIsLoaded(true);
      onLoad?.(e);
    },
    [onLoad],
  );

  const handleError = useCallback(
    (e: ImageErrorEventData) => {
      setIsError(true);
      setIsLoaded(true);
      onError?.(e);
    },
    [onError],
  );

  const resolvedRecyclingKey =
    recyclingKey ?? (sourceKey !== undefined ? String(sourceKey) : undefined);

  return (
    <View style={[styles.container, style]}>
      {!isLoaded && !isError && (
        <View style={styles.absoluteFull} pointerEvents="none">
          {showIconLoading ? (
            <ActivityIndicator color={theme.primary} style={styles.absoluteFull} />
          ) : resolvedLoadingSource ? (
            <ExpoImage
              source={resolvedLoadingSource}
              style={styles.absoluteFull}
              contentFit="none"
            />
          ) : resolvedThumbnailSource ? (
            <View style={[styles.absoluteFull, styles.center]}>
              <ExpoImage
                source={resolvedThumbnailSource}
                style={styles.absoluteFull}
                contentFit={resolvedContentFit}
              />
              <ActivityIndicator color={theme.accent} />
            </View>
          ) : (
            <AppSkeleton width="100%" height="100%" />
          )}
        </View>
      )}

      <ExpoImage
        {...rest}
        source={finalSource}
        style={styles.absoluteFull}
        contentFit={resolvedContentFit}
        cachePolicy={cachePolicy}
        transition={animationDuration}
        recyclingKey={resolvedRecyclingKey}
        onLoad={handleLoad}
        onError={handleError}
      />

      {isError && !errorSource && (
        <View style={[styles.absoluteFull, styles.errorContainer]}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      )}
    </View>
  );
};

export default memo(AppImage);
