import React, { ReactNode, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  Pressable,
  ViewStyle,
  TextStyle,
  StyleProp,
  ColorValue,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s, vs, fs } from '@/theme/Responsive';

export interface AppButtonProps {
  onPress?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  color?: ColorValue;
  bottomColor?: ColorValue;
  depth?: number;
  disabled?: boolean;
  loading?: boolean;
  disableAnimation?: boolean;
  debounceTime?: number;
  title?: string;
  testID?: string;
  accessibilityLabel?: string;
}

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 150,
  mass: 0.5,
};

const AppButton: React.FC<AppButtonProps> = ({
  onPress,
  children,
  style,
  contentStyle,
  textStyle,
  color,
  bottomColor,
  depth = vs(6),
  disabled = false,
  loading = false,
  disableAnimation = false,
  debounceTime = 0,
  title,
  testID,
  accessibilityLabel,
}) => {
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];
  const isDisabled = disabled || loading;

  const finalColor = color || theme.primary;
  const finalBottomColor =
    bottomColor || (mode === 'light' ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.1)');

  const translateY = useSharedValue(0);
  const lastPressTime = useRef<number>(0);

  useEffect(
    () => () => {
      cancelAnimation(translateY);
    },
    [translateY],
  );

  const memoizedStyles = useMemo(() => {
    const activeSurfaceColor = isDisabled ? theme.disabled : finalColor;
    const activeBottomColor = isDisabled ? theme.disabledBottom : finalBottomColor;

    return {
      wrapper: [style, isDisabled && styles.disabledOpacity],
      bottom: [styles.bottomLayer, { backgroundColor: activeBottomColor, borderRadius: s(12) }],
      surface: [
        styles.surface,
        {
          backgroundColor: activeSurfaceColor,
          borderRadius: s(12),
          bottom: depth,
          borderColor: theme.glassBorder,
        },
        contentStyle,
      ],
      text: [
        styles.text,
        {
          marginBottom: -depth,
          color: isDisabled ? theme.disabledText : theme.textInverted,
        },
        textStyle,
      ],
    };
  }, [finalColor, finalBottomColor, depth, isDisabled, style, contentStyle, textStyle, theme]);

  const animatedSurfaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (isDisabled || disableAnimation) return;
    translateY.value = withSpring(depth, SPRING_CONFIG);
  }, [isDisabled, disableAnimation, depth, translateY]);

  const handlePressOut = useCallback(() => {
    if (isDisabled || disableAnimation) return;
    translateY.value = withSpring(0, SPRING_CONFIG);
  }, [isDisabled, disableAnimation, translateY]);

  const handlePress = useCallback(() => {
    if (isDisabled) return;

    if (debounceTime > 0) {
      const now = Date.now();
      if (now - lastPressTime.current < debounceTime) return;
      lastPressTime.current = now;
    }

    onPress?.();
  }, [isDisabled, debounceTime, onPress]);

  return (
    <View style={memoizedStyles.wrapper}>
      <View style={memoizedStyles.bottom} />

      <Animated.View style={animatedSurfaceStyle}>
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? title}
          accessibilityState={{ disabled: isDisabled, busy: loading }}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          disabled={isDisabled}
          unstable_pressDelay={0}
          hitSlop={s(8)}
          style={memoizedStyles.surface}>
          <View style={styles.contentContainer}>
            {loading ? (
              <ActivityIndicator size="small" color={theme.textInverted} />
            ) : title ? (
              <Text style={memoizedStyles.text}>{title}</Text>
            ) : typeof children === 'string' ? (
              <Text style={memoizedStyles.text}>{children}</Text>
            ) : (
              children
            )}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  disabledOpacity: {
    opacity: 0.6,
  },
  bottomLayer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  surface: {
    paddingVertical: vs(16),
    paddingHorizontal: s(24),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  contentContainer: { justifyContent: 'center', alignItems: 'center' },
  text: {
    fontSize: fs(18),
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});

export default React.memo(AppButton);
