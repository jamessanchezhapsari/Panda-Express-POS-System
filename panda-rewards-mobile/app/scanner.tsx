import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { claimQrSession } from '@/services/qr';

type ScanStage = 'permission' | 'ready' | 'claiming' | 'success' | 'error';
const SCAN_RESET_DELAY_MS = 2500;

export default function ScannerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [stage, setStage] = useState<ScanStage>('permission');
  const [message, setMessage] = useState('Align the QR code inside the frame.');
  const [lastScan, setLastScan] = useState<string | null>(null);
  const isProcessing = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!permission) {
        requestPermission();
      } else if (permission?.granted) {
        setStage('ready');
      }
    }, [permission, requestPermission])
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.blockTitle}>Sign in required</Text>
        <Text style={styles.description}>
          You must be logged in on your phone before linking to the kiosk. Please head back and sign
          in first.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/(auth)/login')}>
          <Text style={styles.primaryText}>Go to login</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator />
        <Text style={styles.statusText}>Checking camera permission…</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    const showSettingsButton = !permission.canAskAgain;
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionCard}>
          <Text style={styles.blockTitle}>Camera Access</Text>
          <Text style={styles.description}>
            The Panda scanner needs your camera to read QR codes from the kiosk screen.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={requestPermission}>
            <Text style={styles.primaryText}>
              {permission.status === 'denied' ? 'Try again' : 'Request permission'}
            </Text>
          </TouchableOpacity>
          {showSettingsButton && (
            <TouchableOpacity
              style={[styles.primaryButton, styles.secondaryButton]}
              onPress={() => Linking.openSettings()}>
              <Text style={styles.primaryText}>Open Android Settings</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (isProcessing.current) return;
    const code = (result?.data || result?.rawValue || '').trim();
    if (!code || code === lastScan) return;
    isProcessing.current = true;
    setStage('claiming');
    setLastScan(code);
    setMessage('Linking kiosk…');
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await claimQrSession(code);
      setStage('success');
      setMessage('Kiosk linked! Return to the kiosk to continue ordering.');
    } catch (error: any) {
      setStage('error');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (error?.response?.status === 401) {
        setMessage('Session expired. Please sign in again.');
      } else if (error?.response?.status === 410) {
        setMessage('This QR code expired. Refresh on the kiosk and try again.');
      } else if (error?.response?.status === 404) {
        setMessage('Code not found. Make sure you scanned the current screen.');
      } else if (error?.response?.status === 409) {
        setMessage('Someone already claimed this code. Refresh on the kiosk.');
      } else {
        setMessage('Unable to link the kiosk. Please try again.');
      }
    } finally {
      setTimeout(() => {
        isProcessing.current = false;
        setStage('ready');
        setMessage('Align the QR code inside the frame.');
      }, SCAN_RESET_DELAY_MS);
    }
  };

  return (
    <SafeAreaView style={styles.scannerSafeArea}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
        onBarcodeScanned={stage === 'ready' ? handleBarcodeScanned : undefined}>
        <View style={styles.overlay}>
          <View style={styles.guide} />
          <View style={styles.promptCard}>
            <Text style={styles.promptTitle}>{stage === 'ready' ? 'Scan kiosk QR' : stage === 'success' ? 'Linked!' : 'Hold on…'}</Text>
            <Text style={styles.promptMessage}>{message}</Text>
            {stage === 'success' && (
              <TouchableOpacity style={[styles.primaryButton, styles.smallButton]} onPress={() => router.back()}>
                <Text style={styles.primaryText}>Return home</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </CameraView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  scannerSafeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 40,
  },
  guide: {
    alignSelf: 'center',
    width: 280,
    height: 280,
    borderRadius: 32,
    borderWidth: 4,
    borderColor: '#FFFFFFAA',
    backgroundColor: '#00000030',
  },
  promptCard: {
    marginHorizontal: 24,
    borderRadius: 20,
    padding: 20,
    backgroundColor: '#111827EE',
  },
  promptTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  promptMessage: {
    color: '#E5E7EB',
  },
  primaryButton: {
    marginTop: 18,
    borderRadius: 12,
    backgroundColor: '#C8102E',
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#5F6368',
  },
  primaryText: {
    color: '#fff',
    fontWeight: '700',
  },
  smallButton: {
    paddingVertical: 10,
  },
  permissionCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 24,
    marginTop: 40,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  blockTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    color: '#4B5563',
    textAlign: 'center',
  },
  statusText: {
    marginTop: 12,
    fontWeight: '600',
  },
});

