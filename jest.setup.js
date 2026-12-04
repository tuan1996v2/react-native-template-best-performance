/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('react-native-keyboard-controller', () => {
  const { View, ScrollView } = require('react-native');
  return {
    KeyboardProvider: ({ children }) => children,
    KeyboardAwareScrollView: ScrollView,
    KeyboardStickyView: View,
    useKeyboardHandler: jest.fn(),
    useReanimatedKeyboardAnimation: () => ({
      height: { value: 0 },
      progress: { value: 0 },
    }),
  };
});

jest.mock('react-native-worklets', () => ({
  runOnJS: fn => fn,
  runOnUI: fn => fn,
}));

jest.mock('react-native-reanimated', () => {
  const { View, Text, Image, ScrollView, FlatList } = require('react-native');
  const Animated = {
    View,
    Text,
    Image,
    ScrollView,
    FlatList,
    createAnimatedComponent: Comp => Comp,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: initial => ({ value: initial }),
    useDerivedValue: fn => ({ value: fn() }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useAnimatedScrollHandler: () => jest.fn(),
    useFrameCallback: jest.fn(),
    withTiming: val => val,
    withSpring: val => val,
    withRepeat: val => val,
    withSequence: (...vals) => vals[0],
    withDelay: (_, val) => val,
    interpolate: val => val,
    interpolateColor: () => '#000000',
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    Easing: { linear: jest.fn(), ease: jest.fn(), bezier: () => jest.fn(), out: fn => fn },
    runOnJS: fn => fn,
    runOnUI: fn => fn,
    cancelAnimation: jest.fn(),
    FadeIn: { duration: () => ({}) },
    FadeOut: { duration: () => ({}) },
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { ScrollView, FlatList } = require('react-native');
  const createGesture = () => {
    const g = {};
    [
      'onBegin',
      'onStart',
      'onUpdate',
      'onEnd',
      'onFinalize',
      'maxDuration',
      'activeOffsetX',
      'activeOffsetY',
      'failOffsetX',
      'failOffsetY',
      'minDistance',
      'numberOfTaps',
      'enabled',
      'simultaneousWithExternalGesture',
    ].forEach(method => {
      g[method] = () => g;
    });
    return g;
  };
  return {
    GestureHandlerRootView: ({ children }) => children,
    GestureDetector: ({ children }) => children,
    Gesture: {
      Pan: createGesture,
      Tap: createGesture,
      Pinch: createGesture,
      Fling: createGesture,
      LongPress: createGesture,
      Exclusive: (...gestures) => gestures[0],
      Simultaneous: (...gestures) => gestures[0],
      Race: (...gestures) => gestures[0],
    },
    ScrollView,
    FlatList,
    State: {},
    Directions: {},
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const SafeAreaInsetsContext = React.createContext(inset);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: View,
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});

jest.mock('react-native-screens', () => {
  const { View } = require('react-native');
  return new Proxy(
    {
      enableScreens: jest.fn(),
      screensEnabled: jest.fn(() => true),
      enableFreeze: jest.fn(),
      freezeEnabled: jest.fn(() => false),
      shouldUseActivityState: true,
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (prop === '__esModule') return true;
        return View;
      },
    },
  );
});

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn().mockResolvedValue(undefined),
  isVisible: jest.fn().mockResolvedValue(false),
  useHideAnimation: jest.fn(),
}));

jest.mock('react-native-localize', () => ({
  getLocales: () => [{ countryCode: 'VN', languageTag: 'vi-VN', languageCode: 'vi', isRTL: false }],
  getNumberFormatSettings: () => ({ decimalSeparator: '.', groupingSeparator: ',' }),
  getCalendar: () => 'gregorian',
  getCountry: () => 'VN',
  getCurrencies: () => ['VND'],
  getTemperatureUnit: () => 'celsius',
  getTimeZone: () => 'Asia/Ho_Chi_Minh',
  uses24HourClock: () => true,
  usesMetricSystem: () => true,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}));

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const SvgMock = props => React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: SvgMock,
    Svg: SvgMock,
    Path: SvgMock,
    Circle: SvgMock,
    Rect: SvgMock,
    Line: SvgMock,
    G: SvgMock,
    Defs: SvgMock,
    LinearGradient: SvgMock,
    Stop: SvgMock,
    Polygon: SvgMock,
    Polyline: SvgMock,
  };
});

jest.mock('@react-native-firebase/app', () => ({
  getApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn().mockResolvedValue('mock-fcm-token'),
  onTokenRefresh: jest.fn(() => jest.fn()),
  requestPermission: jest.fn().mockResolvedValue(1),
  onMessage: jest.fn(() => jest.fn()),
  setBackgroundMessageHandler: jest.fn(),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn().mockResolvedValue(null),
  AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0 },
}));

jest.mock('expo-image', () => {
  const { Image } = require('react-native');
  return { Image };
});

jest.mock('expo-blur', () => {
  const { View } = require('react-native');
  return { BlurView: View };
});

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: View };
});

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('mock-id'),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
}));

jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  saveToLibraryAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-camera', () => {
  const { View } = require('react-native');
  return {
    CameraView: View,
    Camera: {
      scanFromURLAsync: jest.fn().mockResolvedValue([]),
    },
    useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()],
  };
});

jest.mock('react-native-vision-camera', () => {
  const { View } = require('react-native');
  return {
    Camera: View,
    useCameraDevices: () => [],
    useCameraPermission: () => ({ hasPermission: true, requestPermission: jest.fn() }),
    useMicrophonePermission: () => ({ hasPermission: true, requestPermission: jest.fn() }),
    usePhotoOutput: () => ({}),
    useVideoOutput: () => ({}),
  };
});

jest.mock('react-native-vision-camera-location', () => ({
  useCameraLocation: () => ({}),
}));

jest.mock('react-native-vision-camera-resizer', () => ({}));

jest.mock('react-native-video', () => {
  const { View } = require('react-native');
  return {
    VideoView: View,
    useVideoPlayer: () => ({ play: jest.fn(), pause: jest.fn(), loop: false }),
  };
});

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn().mockResolvedValue({ didCancel: true }),
  launchCamera: jest.fn().mockResolvedValue({ didCancel: true }),
}));

jest.mock('react-native-reanimated-carousel', () => {
  const { View } = require('react-native');
  return {
    Carousel: View,
    Pagination: { Basic: View },
  };
});

jest.mock('react-native-gesture-image-viewer', () => {
  const { View } = require('react-native');
  return {
    GestureViewer: View,
    useGestureViewerState: () => ({ currentIndex: 0, totalCount: 0 }),
  };
});

jest.mock('@shopify/flash-list', () => {
  const { FlatList } = require('react-native');
  return { FlashList: FlatList };
});

jest.mock('react-native-mmkv', () => {
  const createInMemoryMMKV = () => {
    const store = new Map();
    return {
      getString: key => {
        const v = store.get(key);
        return typeof v === 'string' ? v : undefined;
      },
      getBoolean: key => {
        const v = store.get(key);
        return typeof v === 'boolean' ? v : undefined;
      },
      getNumber: key => {
        const v = store.get(key);
        return typeof v === 'number' ? v : undefined;
      },
      set: (key, value) => {
        store.set(key, value);
      },
      contains: key => store.has(key),
      remove: key => store.delete(key),
      getAllKeys: () => Array.from(store.keys()),
      clearAll: () => store.clear(),
    };
  };
  return {
    createMMKV: () => createInMemoryMMKV(),
    createMockMMKV: () => createInMemoryMMKV(),
  };
});

global.__reanimatedWorkletInit = jest.fn();
