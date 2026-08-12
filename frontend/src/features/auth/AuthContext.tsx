import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { LoginPayload, LoginResponse, RegisterPayload, User } from '@/features/auth/types';
import {
  apiGet,
  apiPost,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  onAuthFailure,
  refreshSession,
  setAccessToken,
  setRefreshToken,
} from '@/lib/api-client';

type AuthContextValue = {
  user: User | null;
  accessToken: string | null;
  bootstrapping: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function applyAuthSession(data: LoginResponse) {
  setAccessToken(data.access_token);
  setRefreshToken(data.refresh_token);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const handleAuthFailure = useCallback(() => {
    clearTokens();
    setUser(null);
    setAccessTokenState(null);
    navigate('/login', { replace: true });
    toast.error('Sesi berakhir, silakan masuk kembali.');
  }, [navigate]);

  useEffect(() => {
    onAuthFailure(handleAuthFailure);
  }, [handleAuthFailure]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const storedRefresh = getRefreshToken();
      if (!storedRefresh) {
        setBootstrapping(false);
        return;
      }

      try {
        // Access token lives only in memory — restore via shared refreshSession
        // so StrictMode double-mount does not rotate the same refresh token twice.
        let token = getAccessToken();
        if (!token) {
          token = await refreshSession();
        }
        if (!token) {
          if (!cancelled) {
            setUser(null);
            setAccessTokenState(null);
          }
          return;
        }
        if (cancelled) return;

        setAccessTokenState(token);

        const meResponse = await apiGet<User>('/api/auth/me');
        if (cancelled) return;

        setUser(meResponse.data);
      } catch {
        if (!cancelled) {
          clearTokens();
          setUser(null);
          setAccessTokenState(null);
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await apiPost<LoginResponse>('/api/auth/login', payload);
    applyAuthSession(response.data);
    setAccessTokenState(response.data.access_token);
    setUser(response.data.user);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await apiPost<LoginResponse>('/api/auth/register', payload);
    applyAuthSession(response.data);
    setAccessTokenState(response.data.access_token);
    setUser(response.data.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) {
        await apiPost('/api/auth/logout', { refresh_token: refreshToken });
      }
    } finally {
      clearTokens();
      setUser(null);
      setAccessTokenState(null);
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      bootstrapping,
      login,
      register,
      logout,
    }),
    [user, accessToken, bootstrapping, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
