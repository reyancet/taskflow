import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { authApi, TOKEN_STORAGE_KEY } from '../api/client.js';
import { seedIndianSampleData } from '../utils/sampleData.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [initializing, setInitializing] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (active) setInitializing(false);
        return;
      }

      try {
        const data = await authApi.me(storedToken);
        if (active) {
          setUser(data.user);
          setToken(storedToken);
        }
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    hydrateSession();

    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('taskflow:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('taskflow:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async ({ includeSampleData = true, ...payload }) => {
      const data = await authApi.register(payload);
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      if (includeSampleData) {
        try {
          await seedIndianSampleData();
        } catch {
          // Account creation succeeded; user can retry loading sample data from Dashboard
        }
      }
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
