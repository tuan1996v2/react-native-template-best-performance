import * as React from 'react';

import AppProvider from './src/components/portals/AppProvider';
import { IS_DEV } from './src/env';
import { RequestsInspector } from './src/libs/requests-inspector';
import AppNavigation from './src/navigation/AppNavigation';

export default function App() {
  return (
    <RequestsInspector enabled={__DEV__ || IS_DEV}>
      <AppProvider>
        <AppNavigation />
      </AppProvider>
    </RequestsInspector>
  );
}
