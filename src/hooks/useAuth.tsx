import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authService, isSupabaseConfigured } from '@/services';
import type { AuthCredentials, AuthState, SignUpPayload, UserProfile, UserRole } from '@/types';
import { APP_ROUTES } from '@/utils';

interface AuthContextValue extends AuthState {
  signIn: (credentials: AuthCredentials) => Promise<UserProfile | null>;
  signUp: (payload: SignUpPayload) => Promise<{ requiresEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isStudent: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDefaultRouteForRole(role?: UserRole | null): string {
  if (role === 'admin' || role === 'staff') {
    return APP_ROUTES.ADMIN_DASHBOARD;
  }
  return APP_ROUTES.STUDENT_DASHBOARD;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: isSupabaseConfigured,
    isConfigured: isSupabaseConfigured,
    error: null,
  });

  const syncSession = useCallback(async (showSpinner = true) => {
    if (!isSupabaseConfigured) {
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isConfigured: false,
        error: null,
      });
      return;
    }

    if (showSpinner) {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
    }

    try {
      const user = await authService.getCurrentSessionUser();
      setState({
        user,
        isAuthenticated: Boolean(user),
        isLoading: false,
        isConfigured: true,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to verify session.';
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isConfigured: true,
        error: message,
      });
    }
  }, []);

  useEffect(() => {
    void syncSession(true);
    const unsubscribe = authService.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          isConfigured: isSupabaseConfigured,
          error: null,
        });
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void syncSession(false);
      }
    });
    return unsubscribe;
  }, [syncSession]);

  const signIn = useCallback(async (credentials: AuthCredentials): Promise<UserProfile | null> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const user = await authService.signIn(credentials);
      setState({
        user,
        isAuthenticated: Boolean(user),
        isLoading: false,
        isConfigured: isSupabaseConfigured,
        error: null,
      });
      return user;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      throw err;
    }
  }, []);

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        const result = await authService.signUp(payload);
        if (!result.requiresEmailConfirmation) {
          await syncSession(false);
        } else {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed.';
        setState((prev) => ({ ...prev, isLoading: false, error: message }));
        throw err;
      }
    },
    [syncSession],
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isConfigured: isSupabaseConfigured,
      error: null,
    });
  }, []);

  const hasRole = useCallback(
    (roles: UserRole[]) => Boolean(state.user && roles.includes(state.user.role)),
    [state.user],
  );

  return (
    <AuthContext.Provider
      value={{
        ...state,
        signIn,
        signUp,
        signOut,
        refreshSession: () => syncSession(true),
        hasRole,
        isAdmin: state.user?.role === 'admin',
        isStaff: state.user?.role === 'staff',
        isStudent: state.user?.role === 'student',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
