import React, { forwardRef, useEffect, useImperativeHandle, memo } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withSequence,
  withDelay,
  cancelAnimation,
  withSpring,
} from 'react-native-reanimated';
import { s, ms, vs, fs } from '@/theme/Responsive';
import { useThemeStore } from '@/store/useThemeStore';
import { toastManager } from './ToastManager';
import { runOnJS } from 'react-native-worklets';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const triggerNotifyFinished = () => {
  toastManager.notifyFinished();
};

export interface MessageRef {
  animate: (
    item: {
      message: string;
      type: 'success' | 'error' | 'warning';
      duration: number;
    },
    notifyQueue?: boolean,
  ) => void;
  clear: () => void;
}

interface MessageProps {
  isBottom?: boolean;
}

const Message = memo(
  forwardRef<MessageRef, MessageProps>(({ isBottom }, ref) => {
    const mode = useThemeStore(state => state.mode);
    const isDark = useSharedValue(mode === 'dark');

    useEffect(() => {
      isDark.value = mode === 'dark';
    }, [mode, isDark]);

    const message = useSharedValue('');
    const type = useSharedValue<'success' | 'error' | 'warning'>('success');
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(isBottom ? 20 : -20);
    const scale = useSharedValue(1);

    useEffect(
      () => () => {
        cancelAnimation(opacity);
        cancelAnimation(translateY);
        cancelAnimation(scale);
      },
      [opacity, translateY, scale],
    );

    useImperativeHandle(
      ref,
      () => ({
        clear: () => {
          cancelAnimation(opacity);
          cancelAnimation(translateY);
          cancelAnimation(scale);
          opacity.value = 0;
          translateY.value = isBottom ? 20 : -20;
          scale.value = 1;
        },
        animate: (item, notifyQueue = true) => {
          cancelAnimation(opacity);
          cancelAnimation(translateY);
          cancelAnimation(scale);

          message.value = item.message;
          type.value = item.type;

          const duration = item.duration;

          scale.value = withSequence(
            withTiming(1.04, { duration: 100 }),
            withTiming(1, { duration: 100 }),
          );

          const onEnd = (finished?: boolean) => {
            'worklet';
            if (finished && notifyQueue) {
              runOnJS(triggerNotifyFinished)();
            }
          };

          if (opacity.value >= 0.2) {
            translateY.value = withSequence(
              withTiming(isBottom ? 6 : -6, { duration: 80 }),
              withSpring(0, { damping: 12, stiffness: 100 }),
              withDelay(duration, withTiming(isBottom ? 20 : -20, { duration: 250 })),
            );

            opacity.value = withSequence(
              withTiming(1, { duration: 80 }),
              withDelay(duration, withTiming(0, { duration: 250 }, onEnd)),
            );
          } else {
            opacity.value = 0;
            translateY.value = isBottom ? 20 : -20;

            opacity.value = withSequence(
              withTiming(1, { duration: 250 }),
              withDelay(duration, withTiming(0, { duration: 250 }, onEnd)),
            );

            translateY.value = withSequence(
              withSpring(0, { damping: 12, stiffness: 100 }),
              withDelay(duration, withTiming(isBottom ? 20 : -20, { duration: 250 })),
            );
          }
        },
      }),
      [isBottom, message, type, opacity, translateY, scale],
    );

    const toastAnimatedStyle = useAnimatedStyle(() => {
      const currentType = type.value;
      const dark = isDark.value;
      let bg = dark ? '#064E3B' : '#ECFDF5';
      let border = '#10B981';
      if (currentType === 'error') {
        bg = dark ? '#7F1D1D' : '#FEF2F2';
        border = '#EF4444';
      } else if (currentType === 'warning') {
        bg = dark ? '#78350F' : '#FFFBEB';
        border = '#F59E0B';
      }
      return {
        opacity: opacity.value,
        transform: [{ translateY: translateY.value }, { scale: scale.value }],
        backgroundColor: bg,
        borderColor: border,
      };
    });

    const indicatorAnimatedStyle = useAnimatedStyle(() => {
      const currentType = type.value;
      let border = '#10B981';
      if (currentType === 'error') {
        border = '#EF4444';
      } else if (currentType === 'warning') {
        border = '#F59E0B';
      }
      return {
        backgroundColor: border,
      };
    });

    const textAnimatedStyle = useAnimatedStyle(() => {
      const currentType = type.value;
      const dark = isDark.value;
      let textColor = dark ? '#D1FAE5' : '#065F46';
      if (currentType === 'error') {
        textColor = dark ? '#FEE2E2' : '#991B1B';
      } else if (currentType === 'warning') {
        textColor = dark ? '#FEF3C7' : '#92400E';
      }
      return {
        color: textColor,
      };
    });

    const textAnimatedProps = useAnimatedProps(
      () =>
        ({
          text: message.value,
        } as unknown as TextInputProps),
    );

    const indicatorAnimatedProps = useAnimatedProps(() => {
      const currentType = type.value;
      let label = '✓';
      if (currentType === 'error') {
        label = '✕';
      } else if (currentType === 'warning') {
        label = '!';
      }
      return {
        text: label,
      } as unknown as TextInputProps;
    });

    return (
      <Animated.View style={[styles.toast, toastAnimatedStyle]} pointerEvents="none">
        <Animated.View style={[styles.indicator, indicatorAnimatedStyle]}>
          <AnimatedTextInput
            underlineColorAndroid="transparent"
            editable={false}
            autoCorrect={false}
            spellCheck={false}
            style={styles.indicatorText}
            animatedProps={indicatorAnimatedProps}
            pointerEvents="none"
          />
        </Animated.View>
        <AnimatedTextInput
          underlineColorAndroid="transparent"
          editable={false}
          autoCorrect={false}
          spellCheck={false}
          multiline={true}
          style={[styles.text, textAnimatedStyle]}
          animatedProps={textAnimatedProps}
          pointerEvents="none"
        />
      </Animated.View>
    );
  }),
);

const styles = StyleSheet.create({
  toast: {
    marginHorizontal: s(16),
    paddingVertical: vs(12),
    paddingHorizontal: s(14),
    borderRadius: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  indicator: {
    width: ms(24),
    height: ms(24),
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: s(10),
  },
  indicatorText: {
    color: '#FFF',
    fontSize: fs(12),
    fontWeight: '900',
    textAlign: 'center',
    padding: 0,
    includeFontPadding: false,
  },
  text: {
    flex: 1,
    fontSize: fs(14),
    fontWeight: '600',
    padding: 0,
    includeFontPadding: false,
  },
});

export default Message;
