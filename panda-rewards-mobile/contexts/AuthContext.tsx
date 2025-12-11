import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAuthToken, saveAuthToken, deleteAuthToken } from '@/services/auth';
import { api, setApiAuthToken } from '@/services/api';
import type { Customer } from '@/types/user';

type AuthContextValue = {
  user: Customer | null;
  token: string | null;
  isLoading: boolean;
  loginWithCredentials: (params: { email: string; password: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  debugLogin: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Customer | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const bootstrapRan = useRef(false);

  const hydrateProfile = useCallback(
    async (incomingToken?: string | null) => {
      try {
        const activeToken = incomingToken ?? token;
        if (!activeToken) {
          setUser(null);
          return;
        }
        setApiAuthToken(activeToken);
        const res = await api.get('/api/customer/me');
        setUser({
          id: String(res.data.customer.id),
          name: res.data.customer.full_name ?? 'Panda Guest',
          email: res.data.customer.email ?? 'unknown@pandaexpress.com',
          points: res.data.customer.points ?? 0,
        });
      } catch (error) {
        console.warn('[Auth] Failed to hydrate profile', error);
        setUser(null);
      }
    },
    [token]
  );

  useEffect(() => {
    if (bootstrapRan.current) return;
    bootstrapRan.current = true;

    const bootstrap = async () => {
      const storedToken = await getAuthToken();
      if (storedToken) {
        setToken(storedToken);
        await hydrateProfile(storedToken);
      }
      setIsLoading(false);
    };

    bootstrap();
  }, [hydrateProfile]);

  const persistSession = useCallback(
    async (incomingToken: string | null, profile: Customer | null) => {
      if (incomingToken) {
        await saveAuthToken(incomingToken);
        setToken(incomingToken);
        setApiAuthToken(incomingToken);
      } else {
        await deleteAuthToken();
        setToken(null);
        setApiAuthToken(null);
      }
      setUser(profile);
    },
    []
  );

  const loginWithCredentials = useCallback(async ({ email, password }: { email: string; password: string }) => {
    setIsLoading(true);
    try {
      const res = await api.post('/api/customer/login', { email, password });
      const incomingToken: string | undefined = res.data?.token;
      const customer: Customer = {
        id: String(res.data.customer.id),
        name: res.data.customer.full_name,
        email: res.data.customer.email,
        points: res.data.customer.points ?? 0,
      };
      await persistSession(incomingToken ?? null, customer);
    } finally {
      setIsLoading(false);
    }
  }, [persistSession]);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    try {
      const { GoogleSignin } = await import('@react-native-google-signin/google-signin');

      // Fetch client ID from backend to avoid hardcoding in the app
      const clientIdRes = await api.get('/api/customer/google-client-id');
      const webClientId: string | undefined = clientIdRes.data?.clientId;

      if (!webClientId) {
        throw new Error('Google Client ID is not configured on the server');
      }

      GoogleSignin.configure({
        webClientId,
        offlineAccess: false,
      });

      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();

      const res = await api.post('/api/customer/login/google', {
        credential: userInfo.data.idToken,
      });

      const incomingToken: string | undefined = res.data?.token;
      const customer: Customer = {
        id: String(res.data.customer.id),
        name: res.data.customer.full_name,
        email: res.data.customer.email,
        points: res.data.customer.points ?? 0,
      };

      await persistSession(incomingToken ?? null, customer);
    } finally {
      setIsLoading(false);
    }
  }, [persistSession]);

  const debugLogin = useCallback(async () => {
    const demoToken = `debug-${Date.now()}`;
    await persistSession(demoToken, {
      id: 'debug-user',
      name: 'Debug Panda',
      email: 'debug@pandaexpress.com',
      points: 1234,
    });
  }, [persistSession]);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await persistSession(null, null);
      await api.post('/api/customer/logout').catch(() => undefined);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      await hydrateProfile();
    } finally {
      setIsLoading(false);
    }
  }, [hydrateProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      loginWithCredentials,
      loginWithGoogle,
      logout,
      refreshProfile,
      debugLogin,
    }),
    [user, token, isLoading, loginWithCredentials, loginWithGoogle, logout, refreshProfile, debugLogin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}

