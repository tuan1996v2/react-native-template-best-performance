import { Platform, PermissionsAndroid } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  getMessaging,
  getToken,
  onTokenRefresh,
  requestPermission,
  onMessage,
  setBackgroundMessageHandler,
  onNotificationOpenedApp,
  getInitialNotification,
  AuthorizationStatus,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import NavigationService, { RootStackParamList } from '@/navigation/NavigationService';
import { toast } from '@/components/ui/alert/useAlertStore';

const messaging = getMessaging();
const CHANNEL_ID = 'default_channel_id_v2';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// 1. Tạo Channel (Android)
export const createDefaultNotificationChannel = async () => {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Default Channel',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
    console.log('[FCM] ✅ Channel created');
  } catch (error) {
    console.error('[FCM] ❌ Channel error:', error);
  }
};

// 2. Xin quyền Android 13+
const requestAndroidPermission = async () => {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }
  return true;
};

// 3. Lấy Token
export const getFCMTokenAndSendToServer = async (setDeviceToken?: (token: string) => void) => {
  try {
    const permissionGranted = await requestAndroidPermission();

    if (!permissionGranted) {
      console.log('[FCM] ❌ Không có quyền POST_NOTIFICATIONS');
      return;
    }

    const token = await getToken(messaging);
    if (token) {
      setDeviceToken?.(token);
      console.log('[FCM] 🎯 Token:', token);
    }
  } catch (error) {
    console.error('[FCM] ❌ Token error:', error);
    toast.error('Lỗi khi lấy token thông báo');
  }
};

// 4. Hiển thị thông báo khi đang mở App (Foreground) qua expo-notifications
const showLocalNotification = async (remoteMessage: RemoteMessage) => {
  if (!remoteMessage?.notification) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: remoteMessage.notification.title ?? undefined,
        body: remoteMessage.notification.body ?? undefined,
        data: (remoteMessage.data as Record<string, unknown>) ?? {},
        sound: 'default',
      },
      trigger: null,
    });
  } catch (error) {
    console.log('[FCM] ❌ Local notification error:', error);
  }
};

// 5. Xử lý điều hướng khi bấm vào thông báo
const handleNotificationData = (data?: Record<string, unknown> | null) => {
  if (!data) return;

  const screen = typeof data.screen === 'string' ? data.screen : undefined;
  console.log('[FCM] 👆 Action:', screen || 'Default');

  if (screen) {
    NavigationService.navigate(screen as keyof RootStackParamList);
  } else {
    NavigationService.navigate('HomeScreen');
  }
};

// 6. Setup tổng thể
export const setupFCM = async () => {
  await createDefaultNotificationChannel();

  const authStatus = await requestPermission(messaging);
  const enabled =
    authStatus === AuthorizationStatus.AUTHORIZED || authStatus === AuthorizationStatus.PROVISIONAL;

  if (!enabled) return;

  // 🔄 Token refresh — gửi token mới lên server khi Firebase rotate
  onTokenRefresh(messaging, newToken => {
    console.log('[FCM] 🔄 Token refreshed:', newToken);
    // TODO: Gửi newToken lên server API của bạn
  });

  // Lắng nghe Foreground
  onMessage(messaging, async remoteMessage => {
    console.log('[FCM] 🔔 Foreground message');
    await showLocalNotification(remoteMessage);
  });

  // Lắng nghe Background (Firebase)
  setBackgroundMessageHandler(messaging, async () => {
    console.log('[FCM] 💤 Background message');
  });

  // Lắng nghe tương tác thông báo (expo-notifications)
  Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    handleNotificationData(data);
  });

  // App mở từ background (Firebase)
  onNotificationOpenedApp(messaging, remoteMessage => {
    handleNotificationData(remoteMessage.data as Record<string, unknown> | undefined);
  });

  // App mở từ trạng thái tắt hẳn (Killed)
  getInitialNotification(messaging).then(remoteMessage => {
    if (remoteMessage) {
      handleNotificationData(remoteMessage.data as Record<string, unknown> | undefined);
    }
  });
};
