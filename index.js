/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerFCMBackgroundHandler } from './src/firebase/fcmService';

if (__DEV__) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('./ReactotronConfig');
}

registerFCMBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
