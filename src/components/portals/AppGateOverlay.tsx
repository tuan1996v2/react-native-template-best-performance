import React, { useCallback } from 'react';
import { Linking, View } from 'react-native';
import EmptyState from '@/components/ui/emptyState/EmptyState';
import { IconAlert } from '@/assets/icon';
import { useFeatureFlagStore } from '@/store/useFeatureFlagStore';
import { useStyles } from '@/theme/useStyles';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { s } from '@/theme/Responsive';
import logger from '@/utils/logger';
import { createAppGateOverlayStyles } from './AppGateOverlay.styles';

/**
 * Global Force-Update & Maintenance Gate Overlay.
 * Chặn toàn màn hình khi server/Remote Config bật `isForceUpdateRequired` hoặc `isMaintenanceMode`.
 * Trả về `null` trong trạng thái hoạt động bình thường.
 */
const AppGateOverlay: React.FC = () => {
  const isForceUpdateRequired = useFeatureFlagStore(state => state.isForceUpdateRequired);
  const forceUpdateMessage = useFeatureFlagStore(state => state.forceUpdateMessage);
  const storeUrl = useFeatureFlagStore(state => state.storeUrl);
  const isMaintenanceMode = useFeatureFlagStore(state => state.isMaintenanceMode);
  const maintenanceMessage = useFeatureFlagStore(state => state.maintenanceMessage);

  const styles = useStyles(createAppGateOverlayStyles);
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const handleOpenStore = useCallback(() => {
    if (!storeUrl) return;
    Linking.openURL(storeUrl).catch(err => {
      logger.error('[AppGateOverlay] Failed to open store URL', err, { storeUrl });
    });
  }, [storeUrl]);

  if (!isForceUpdateRequired && !isMaintenanceMode) {
    return null;
  }

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      {isForceUpdateRequired ? (
        <EmptyState
          icon={<IconAlert width={s(30)} height={s(30)} fill={theme.warning} />}
          title="Yêu cầu cập nhật ứng dụng"
          description={forceUpdateMessage}
          actionLabel={storeUrl ? 'Cập nhật ngay' : undefined}
          onAction={storeUrl ? handleOpenStore : undefined}
        />
      ) : (
        <EmptyState
          icon={<IconAlert width={s(30)} height={s(30)} fill={theme.primary} />}
          title="Hệ thống đang bảo trì"
          description={maintenanceMessage}
        />
      )}
    </View>
  );
};

export default React.memo(AppGateOverlay);
