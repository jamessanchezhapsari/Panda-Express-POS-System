import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import axios, { isAxiosError } from 'axios';

import { useAuth } from '@/contexts/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { loginWithCredentials, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    try {
      await loginWithCredentials({ email, password });
      router.replace('/(tabs)');
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        const message =
          err.response?.data?.error === 'invalid_credentials'
            ? 'Invalid email or password.'
            : err.message || 'Unable to sign in.';
        setError(message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>Panda Rewards</Text>
          <Text style={styles.heading}>Sign in to earn points</Text>
          <View style={styles.form}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              inputMode="email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              style={styles.input}
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                secureTextEntry={secure}
                style={[styles.input, styles.passwordInput]}
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                style={styles.toggleSecure}
                onPress={() => setSecure((prev) => !prev)}>
                <Text style={styles.toggleSecureText}>{secure ? 'Show' : 'Hide'}</Text>
              </TouchableOpacity>
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!email || !password || isLoading}
              style={[styles.primaryButton, (!email || !password || isLoading) && styles.buttonDisabled]}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setError('')} style={styles.secondaryLink}>
              <Text style={styles.secondaryText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  brand: {
    fontSize: 22,
    fontWeight: '700',
    color: '#C8102E',
    marginBottom: 8,
    textAlign: 'center',
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 32,
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  label: {
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  passwordRow: {
    position: 'relative',
    marginBottom: 16,
  },
  passwordInput: {
    paddingRight: 70,
    marginBottom: 0,
  },
  toggleSecure: {
    position: 'absolute',
    right: 12,
    top: 10,
    padding: 6,
  },
  toggleSecureText: {
    color: '#C8102E',
    fontWeight: '600',
  },
  error: {
    color: '#B00020',
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#C8102E',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryLink: {
    marginTop: 18,
    alignItems: 'center',
  },
  secondaryText: {
    color: '#5F6368',
    fontWeight: '600',
  },
});

