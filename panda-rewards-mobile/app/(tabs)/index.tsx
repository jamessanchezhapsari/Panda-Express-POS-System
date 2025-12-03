import { Image } from 'expo-image';
import { ActivityIndicator, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { useCallback, useEffect, useState } from 'react';

import { HelloWave } from '@/components/hello-wave';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Link, useRouter } from 'expo-router';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

export default function HomeScreen() {
  const router = useRouter();
  const { user, token, isLoading: authLoading, debugLogin, logout } = useAuth();
  const [weather, setWeather] = useState<{ temperature: number; condition: string } | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const fetchWeather = useCallback(async () => {
    try {
      console.log('[Phase 1] Starting weather fetch...');
      setLoadingWeather(true);
      setWeatherError(null);
      const res = await api.get('/api/weather');
      console.log('[Phase 1] Weather response:', res.data);
      setWeather(res.data);
    } catch (err: any) {
      console.error('[Phase 1] Weather error:', err);
      setWeather(null);
      setWeatherError(err?.message ?? 'Failed to load weather');
    } finally {
      setLoadingWeather(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather();
  }, [fetchWeather]);

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.reactLogo}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Panda Rewards</ThemedText>
        <HelloWave />
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Phase 1 • API Connection Test</ThemedText>
        {loadingWeather && (
          <ThemedView style={styles.row}>
            <ActivityIndicator />
            <ThemedText>Contacting backend...</ThemedText>
          </ThemedView>
        )}

        {!loadingWeather && weather && (
          <ThemedView style={styles.row}>
            <ThemedText>
              {`College Station Weather: ${weather.temperature.toFixed(1)}° • ${weather.condition}`}
            </ThemedText>
          </ThemedView>
        )}

        {!loadingWeather && weatherError && (
          <ThemedView style={styles.row}>
            <ThemedText style={styles.error}>{weatherError}</ThemedText>
          </ThemedView>
        )}

        <TouchableOpacity style={styles.retryButton} onPress={fetchWeather}>
          <ThemedText style={styles.retryText}>Retry Weather Fetch</ThemedText>
        </TouchableOpacity>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Phase 2 • Auth Storage Debug</ThemedText>
        <ThemedText>{`Token stored: ${token ? 'yes' : 'no'}`}</ThemedText>
        <ThemedText>
          {user ? `Logged in as ${user.name} (${user.email})` : 'No customer linked'}
        </ThemedText>
        {authLoading && (
          <ThemedView style={styles.row}>
            <ActivityIndicator size="small" />
            <ThemedText>Syncing secure storage…</ThemedText>
          </ThemedView>
        )}
        <TouchableOpacity
          style={[styles.actionButton, styles.primaryButton]}
          disabled={authLoading}
          onPress={debugLogin}>
          <ThemedText style={styles.buttonText}>Mock Login (stores token)</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          disabled={authLoading || !token}
          onPress={logout}>
          <ThemedText style={styles.buttonText}>Clear Secure Storage</ThemedText>
        </TouchableOpacity>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Step 1: Try it</ThemedText>
        <ThemedText>
          Edit <ThemedText type="defaultSemiBold">app/(tabs)/index.tsx</ThemedText> to see changes.
          Press{' '}
          <ThemedText type="defaultSemiBold">
            {Platform.select({
              ios: 'cmd + d',
              android: 'cmd + m',
              web: 'F12',
            })}
          </ThemedText>{' '}
          to open developer tools.
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <Link href="/modal">
          <Link.Trigger>
            <ThemedText type="subtitle">Step 2: Explore</ThemedText>
          </Link.Trigger>
          <Link.Preview />
          <Link.Menu>
            <Link.MenuAction title="Action" icon="cube" onPress={() => alert('Action pressed')} />
            <Link.MenuAction
              title="Share"
              icon="square.and.arrow.up"
              onPress={() => alert('Share pressed')}
            />
            <Link.Menu title="More" icon="ellipsis">
              <Link.MenuAction
                title="Delete"
                icon="trash"
                destructive
                onPress={() => alert('Delete pressed')}
              />
            </Link.Menu>
          </Link.Menu>
        </Link>

        <ThemedText>
          {`Tap the Explore tab to learn more about what's included in this starter app.`}
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Step 3: Get a fresh start</ThemedText>
        <ThemedText>
          {`When you're ready, run `}
          <ThemedText type="defaultSemiBold">npm run reset-project</ThemedText> to get a fresh{' '}
          <ThemedText type="defaultSemiBold">app</ThemedText> directory. This will move the current{' '}
          <ThemedText type="defaultSemiBold">app</ThemedText> to{' '}
          <ThemedText type="defaultSemiBold">app-example</ThemedText>.
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Phase 5 • Camera Permission Test</ThemedText>
        <ThemedText>
          {`Use your Pixel to open the scanner screen and ensure the camera permission dialog behaves correctly.`}
        </ThemedText>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.push('/scanner')}>
          <ThemedText style={styles.retryText}>Open Scanner Screen</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  retryButton: {
    marginTop: 12,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: '#C8102E',
    alignSelf: 'flex-start',
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
  actionButton: {
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#C8102E',
  },
  secondaryButton: {
    backgroundColor: '#5F6368',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  error: {
    color: '#B00020',
  },
});
