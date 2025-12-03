import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useCameraPermissions } from 'expo-camera';
import {
  ActivityIndicator,
  Linking,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function ScannerPermissionScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  useFocusEffect(
    useCallback(() => {
      // Refresh permission status each time the screen focuses
      permission?.granted === undefined && requestPermission();
    }, [permission?.granted, requestPermission])
  );

  if (!permission) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator />
        <Text style={styles.statusText}>Checking camera permission…</Text>
      </SafeAreaView>
    );
  }

  const showSettingsButton = !permission.canAskAgain && !permission.granted;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Camera Access</Text>
        <Text style={styles.description}>
          The Panda scanner requires camera access to read kiosk QR codes from your phone.
        </Text>

        {permission.granted ? (
          <View style={styles.statePillSuccess}>
            <Text style={styles.stateText}>Camera ready ✅</Text>
          </View>
        ) : (
          <View style={styles.statePillWarning}>
            <Text style={styles.stateText}>Permission not granted</Text>
          </View>
        )}

        {!permission.granted && (
          <TouchableOpacity style={styles.primaryButton} onPress={requestPermission}>
            <Text style={styles.primaryText}>
              {permission.status === 'denied' ? 'Try again' : 'Request permission'}
            </Text>
          </TouchableOpacity>
        )}

        {showSettingsButton && (
          <TouchableOpacity
            style={[styles.primaryButton, styles.secondaryButton]}
            onPress={() => Linking.openSettings()}>
            <Text style={styles.primaryText}>Open Android Settings</Text>
          </TouchableOpacity>
        )}

        {permission.granted && (
          <Text style={styles.description}>
            Phase 6 will mount the live camera view here. For now, grant permission and go back to the
            home screen to continue development.
          </Text>
        )}
      </View>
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
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 24,
    marginTop: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  description: {
    color: '#4B5563',
    marginTop: 12,
  },
  statePillSuccess: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#DCFCE7',
    alignSelf: 'flex-start',
  },
  statePillWarning: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#FCEED8',
    alignSelf: 'flex-start',
  },
  stateText: {
    fontWeight: '600',
    color: '#111827',
  },
  primaryButton: {
    marginTop: 20,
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
  statusText: {
    marginTop: 12,
    fontWeight: '600',
  },
});

