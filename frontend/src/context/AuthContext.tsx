import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AuthUser, LoginCredentials, RegisterData } from '../types/auth.ts';
import { api } from '../services/api.ts';
import { getErrorMessage } from '../utils/errors.ts';

interface AuthContextState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials, rememberMe?: boolean) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

const INACTIVITY_THRESHOLD = 30 * 60 * 1000;
const AuthContext = createContext<AuthContextState | undefined>(undefined);

function useAutoLogout(logoutFn: () => void, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let timer: number | undefined;
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(logoutFn, INACTIVITY_THRESHOLD);
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'scroll'];
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [enabled, logoutFn]);
}

export function AuthProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasInitialized = useRef(false);

  const login = useCallback(async (credentials: LoginCredentials, rememberMe = false) => {
    setIsLoading(true);
    setError(null);
    try {
      setUser(await api.login(credentials, rememberMe));
    } catch (loginError: unknown) {
      const status = typeof loginError === 'object' && loginError !== null && 'status' in loginError
        ? loginError.status
        : undefined;
      const message = status === 401
        ? 'Correo electrónico o contraseña incorrectos'
        : getErrorMessage(loginError, 'Error al iniciar sesión');
      setError(message);
      throw loginError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    setIsLoading(true);
    setError(null);
    try {
      await api.register(data);
    } catch (registerError: unknown) {
      setError(getErrorMessage(registerError, 'Error al registrarse'));
      throw registerError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    api.clearAccessToken();
    setUser(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    if (hasInitialized.current) {
      return;
    }
    hasInitialized.current = true;

    const initialize = async () => {
      if (!api.getAccessToken()) {
        setIsLoading(false);
        return;
      }
      try {
        setUser(await api.getMe());
      } catch {
        api.clearAccessToken();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    void initialize();
  }, []);

  useAutoLogout(logout, user !== null);

  useEffect(() => {
    const handleAuthExpired = () => {
      api.clearAccessToken();
      setUser(null);
    };
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        error,
        login,
        register,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
