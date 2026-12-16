import { Platform } from 'react-native';
import Constants from 'expo-constants';
import Reactotron from 'reactotron-react-native';

const getDeviceLabel = (): string => {
  const platformConstants = Platform.constants as {
    Brand?: string;
    Model?: string;
    Release?: string;
  };
  const deviceName =
    Constants.deviceName ||
    [platformConstants.Brand, platformConstants.Model].filter(Boolean).join(' ') ||
    (Platform.OS === 'ios' ? 'iOS Simulator' : 'Android Device');
  const osVersion =
    Platform.OS === 'ios'
      ? `iOS ${Platform.Version}`
      : `Android ${platformConstants.Release ?? Platform.Version}`;

  return `${deviceName} (${osVersion})`;
};

// Không set cứng host để Reactotron tự động nhận:
// - Simulator / Android USB (adb reverse 9090): localhost:9090
// - Máy thật qua Wi-Fi: <IP-Mac>:9090
const reactotron = Reactotron.configure({
  name: getDeviceLabel(),
})
  .useReactNative({
    networking: {
      ignoreUrls: /symbolicate|localhost:\d+\/logs|logging|__.*__/,
    },
    asyncStorage: false,
  })
  .connect();

export default reactotron;
