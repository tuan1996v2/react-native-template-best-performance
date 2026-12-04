import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { launchImageLibrary } from 'react-native-image-picker';
import { type BarcodeResult } from '../types';

const mapExpoBarcodeResult = (item: BarcodeScanningResult): BarcodeResult => ({
  type: String(item.type),
  data: item.data,
  bounds: item.bounds?.size
    ? {
        width: item.bounds.size.width,
        height: item.bounds.size.height,
      }
    : undefined,
});

export const useQrScanner = () => {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [scannedData, setScannedData] = useState<BarcodeResult | null>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [scanHistory, setScanHistory] = useState<BarcodeResult[]>([]);

  const isCameraPermissionGranted = Boolean(permission?.granted);

  const checkCameraPermission = useCallback(async () => {
    try {
      if (permission?.granted) {
        return;
      }

      const response = await requestPermission();
      if (response.granted) {
        Alert.alert(t('common.success'), t('qr_scan.messages.permission_granted'));
      } else {
        Alert.alert(
          t('qr_scan.messages.permission_denied_title'),
          t('qr_scan.messages.permission_denied_msg'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('qr_scan.messages.try_again'), onPress: checkCameraPermission },
          ],
        );
      }
    } catch (error) {
      console.error('Error checking camera permission:', error);
      Alert.alert('Error', 'Failed to check camera permission');
    }
  }, [permission?.granted, requestPermission, t]);

  const stopScanning = useCallback(async () => {
    setIsScanning(false);
  }, []);

  const handleBarcodeResults = useCallback(
    (results: BarcodeResult[]) => {
      if (results.length > 0) {
        const firstResult = results[0];
        setScannedData(firstResult ?? null);
        setScanHistory(prev => [firstResult, ...prev].filter(Boolean).slice(0, 20));
        stopScanning();
      }
    },
    [stopScanning],
  );

  const handleBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (!isScanning) return;
      handleBarcodeResults([mapExpoBarcodeResult(result)]);
    },
    [handleBarcodeResults, isScanning],
  );

  const startScanning = useCallback(async () => {
    setIsScanning(true);
  }, []);

  const toggleFlashlight = useCallback(async () => {
    setFlashEnabled(prev => !prev);
  }, []);

  const releaseCamera = useCallback(async () => {
    setIsScanning(false);
    setFlashEnabled(false);
  }, []);

  const pickImage = useCallback(async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel) {
        return;
      }
      if (result.errorMessage) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      const uri = result.assets?.[0]?.uri;
      if (!uri) return;

      try {
        const barcodes = await Camera.scanFromURLAsync(uri);
        if (barcodes.length === 0) {
          Alert.alert(t('qr_scan.messages.no_qr_found'), t('qr_scan.messages.no_qr_found_msg'));
          return;
        }
        handleBarcodeResults(barcodes.map(mapExpoBarcodeResult));
      } catch (e) {
        console.error('Scan Error:', e);
        Alert.alert('Error', t('qr_scan.messages.scan_error'));
      }
    } catch (e) {
      console.error('Pick Image Error:', e);
    }
  }, [handleBarcodeResults, t]);

  const clearHistory = useCallback(() => {
    setScanHistory([]);
    setScannedData(null);
  }, []);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      checkCameraPermission();
    }
  }, [permission, checkCameraPermission]);

  return {
    isCameraPermissionGranted,
    isScanning,
    scannedData,
    flashEnabled,
    scanHistory,
    startScanning,
    stopScanning,
    toggleFlashlight,
    releaseCamera,
    pickImage,
    clearHistory,
    checkCameraPermission,
    handleBarcodeScanned,
  };
};
