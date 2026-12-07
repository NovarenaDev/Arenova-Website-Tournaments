import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { AdminUser, Permission, AdminRole } from '../types';
import { ROLE_PERMISSIONS } from '../types';
import { adminLogin, adminGetMe, updateAdminDeviceToken } from '../api';
import { setAdminToken, getAdminToken } from '../api/client';

interface AuthContextType {
  admin:            AdminUser | null;
  loading:          boolean;
  isSuperAdmin:     boolean;
  login:            (email: string, password: string) => Promise<void>;
  logout:           () => void;
  hasPermission:    (p: Permission) => boolean;
  hasAnyPermission: (ps: Permission[]) => boolean;
  can:              (p: Permission) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const TOKEN_KEY         = 'kridext_admin_token';
const REFRESH_KEY       = 'kridext_admin_refresh_token';
const USER_KEY          = 'kridext_admin';
const LAST_ACTIVITY_KEY = 'kridext_admin_last_activity';
const SESSION_TIMEOUT_MS = 5 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    if (typeof window !== 'undefined') {
      const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
      if (last && Date.now() - last >= SESSION_TIMEOUT_MS) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        return null;
      }
      const stored = localStorage.getItem(USER_KEY);
      if (stored) {
        try { return JSON.parse(stored); } catch {}
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(true);

  const logout = () => {
    if (localStorage.getItem(TOKEN_KEY)) {
      updateAdminDeviceToken(null).catch(() => {});
    }
    setAdmin(null);
    setAdminToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  };

  useEffect(() => {
    const restore = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
      if (token && last && Date.now() - last >= SESSION_TIMEOUT_MS) {
        logout();
        setLoading(false);
        return;
      }
      const stored = localStorage.getItem(USER_KEY);
      if (token) {
        if (!last) localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        setAdminToken(token);
        if (stored) {
          try { setAdmin(JSON.parse(stored)); } catch {}
        }
        try {
          const res = await adminGetMe();
          const raw = res?.data || res;
          if (raw && (raw.id || raw._id || raw.email)) {
            const effectivePerms = Array.isArray(raw.effectivePermissions)
              ? raw.effectivePermissions
              : Array.isArray(raw.permissions)
              ? raw.permissions
              : undefined;
            const adminData = effectivePerms ? { ...raw, permissions: effectivePerms } : raw;
            setAdmin(adminData);
            localStorage.setItem(USER_KEY, JSON.stringify(adminData));
          }
        } catch (err: any) {
          console.warn('Session check warning:', err?.message || err);
          if (err?.status === 401) {
            logout();
          }
        }
      }
      setLoading(false);
    };
    restore();
  }, []);

  useEffect(() => {
    if (!admin) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const resetTimer = () => {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        logout();
      }, SESSION_TIMEOUT_MS);
    };
    const checkElapsed = () => {
      const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
      if (last && Date.now() - last >= SESSION_TIMEOUT_MS) {
        logout();
      } else {
        resetTimer();
      }
    };
    const events: Array<keyof WindowEventMap> = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, resetTimer, { passive: true }));
    document.addEventListener('visibilitychange', checkElapsed);
    resetTimer();
    return () => {
      if (timer) clearTimeout(timer);
      events.forEach(ev => window.removeEventListener(ev, resetTimer));
      document.removeEventListener('visibilitychange', checkElapsed);
    };
  }, [admin]);

  const login = async (email: string, password: string) => {
    const res = await adminLogin(email, password);
    const token = res.token;
    const refreshToken = res.refreshToken || res.data?.refreshToken;
    const adminData = res.data;
    setAdminToken(token);
    setAdmin(adminData);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    if (refreshToken) {
      localStorage.setItem(REFRESH_KEY, refreshToken);
    }
    localStorage.setItem(USER_KEY, JSON.stringify(adminData));
  };

  const isSuperAdmin = admin?.role === 'super_admin';

  const hasPermission = (p: Permission): boolean => {
    if (!admin) return false;
    if (admin.role === 'super_admin') return true;
    if (Array.isArray(admin.permissions) && admin.permissions.length > 0) {
      return admin.permissions.includes(p);
    }
    return ROLE_PERMISSIONS[admin.role]?.includes(p) ?? false;
  };

  const hasAnyPermission = (ps: Permission[]): boolean => ps.some(p => hasPermission(p));

  return (
    <AuthContext.Provider value={{ admin, loading, isSuperAdmin, login, logout, hasPermission, hasAnyPermission, can: hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};

