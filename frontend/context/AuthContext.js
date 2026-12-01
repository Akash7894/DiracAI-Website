// context/AuthContext.js
"use client";
import { API_URL } from "@/lib/config";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  useMemo,
} from "react";
import {
  ADMIN_ACCESS_KEY,
  EMPLOYEE_ACCESS_KEY,
  getAdminAccessToken,
  getAdminRefreshToken,
  getEmployeeAccessToken,
  getEmployeeRefreshToken,
  setAdminTokens,
  setEmployeeTokens,
  clearAdminTokens,
  clearEmployeeTokens,
  cleanLegacyAuthData,
  getPanelScope,
} from "@/lib/auth-tokens";

const AuthContext = createContext({
  user: null,
  loading: true,
  isLoggingOut: false,
  adminUser: null,
  employeeUser: null,
  adminLoading: true,
  employeeLoading: true,
  login: async (accessToken, options) => {},
  adminLogin: async (accessToken, refreshToken) => {},
  employeeLogin: async (accessToken, refreshToken) => {},
  logout: async (role) => {},
  adminLogout: async () => {},
  employeeLogout: async () => {},
  refreshUser: async (role) => {},
  refreshAdminUser: async () => {},
  refreshEmployeeUser: async () => {},
});

export function AuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [employeeUser, setEmployeeUser] = useState(null);
  const [adminLoading, setAdminLoading] = useState(true);
  const [employeeLoading, setEmployeeLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isLoggingOutRef = useRef(false);
  const inFlightAdminRef = useRef(null);
  const inFlightEmployeeRef = useRef(null);

  // --------------------------------------------------------------------------
  // Fetch Admin User (Queries ONLY admin endpoints)
  // --------------------------------------------------------------------------
  const fetchAdminUser = useCallback(async (token) => {
    const adminToken = token || getAdminAccessToken();
    if (!adminToken) {
      setAdminUser(null);
      setAdminLoading(false);
      return null;
    }

    if (inFlightAdminRef.current && inFlightAdminRef.current.token === adminToken) {
      return inFlightAdminRef.current.promise;
    }

    const runFetch = async () => {
      setAdminLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/admin/dashboard/`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });

        if (res.ok) {
          const data = await res.json();
          const resolvedUser = data?.user || data;
          setAdminUser(resolvedUser);
          return resolvedUser;
        }

        if (res.status === 401 || res.status === 403) {
          clearAdminTokens();
          setAdminUser(null);
        }
      } catch (err) {
        console.error("fetchAdminUser error:", err);
      } finally {
        setAdminLoading(false);
        inFlightAdminRef.current = null;
      }
      return null;
    };

    const p = runFetch();
    inFlightAdminRef.current = { token: adminToken, promise: p };
    return p;
  }, []);

  // --------------------------------------------------------------------------
  // Fetch Employee User (Queries ONLY employee endpoints)
  // --------------------------------------------------------------------------
  const fetchEmployeeUser = useCallback(async (token) => {
    const employeeToken = token || getEmployeeAccessToken();
    if (!employeeToken) {
      setEmployeeUser(null);
      setEmployeeLoading(false);
      return null;
    }

    if (
      inFlightEmployeeRef.current &&
      inFlightEmployeeRef.current.token === employeeToken
    ) {
      return inFlightEmployeeRef.current.promise;
    }

    const runFetch = async () => {
      setEmployeeLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/employees/me/`, {
          headers: { Authorization: `Bearer ${employeeToken}` },
        });

        if (res.ok) {
          const data = await res.json();
          if (data && (data.employee_id || data.id || data.user_email)) {
            setEmployeeUser(data);
            return data;
          }
        }

        if (res.status === 401 || res.status === 403) {
          clearEmployeeTokens();
          setEmployeeUser(null);
        }
      } catch (err) {
        console.error("fetchEmployeeUser error:", err);
      } finally {
        setEmployeeLoading(false);
        inFlightEmployeeRef.current = null;
      }
      return null;
    };

    const p = runFetch();
    inFlightEmployeeRef.current = { token: employeeToken, promise: p };
    return p;
  }, []);

  // --------------------------------------------------------------------------
  // Logins
  // --------------------------------------------------------------------------
  const adminLogin = useCallback(
    async (access, refresh = null) => {
      if (!access) return;
      cleanLegacyAuthData();
      setAdminTokens(access, refresh);
      try {
        await fetchAdminUser(access);
      } finally {
        window.dispatchEvent(new Event("authChanged"));
      }
    },
    [fetchAdminUser]
  );

  const employeeLogin = useCallback(
    async (access, refresh = null) => {
      if (!access) return;
      cleanLegacyAuthData();
      setEmployeeTokens(access, refresh);
      try {
        await fetchEmployeeUser(access);
      } finally {
        window.dispatchEvent(new Event("authChanged"));
      }
    },
    [fetchEmployeeUser]
  );

  const login = useCallback(
    async (access, options = {}) => {
      const role =
        options?.role ||
        options?.mode ||
        (getPanelScope() === "admin" ? "admin" : "employee");

      if (role === "admin") {
        await adminLogin(access, options?.refresh);
      } else {
        await employeeLogin(access, options?.refresh);
      }
    },
    [adminLogin, employeeLogin]
  );

  // --------------------------------------------------------------------------
  // Logouts
  // --------------------------------------------------------------------------
  const adminLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsLoggingOut(true);

    const refresh = getAdminRefreshToken();
    try {
      if (refresh) {
        await fetch(`${API_URL}/api/logout/blacklist/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ refresh_token: refresh }),
        }).catch(() => null);
      }
      await fetch(`${API_URL}/api/logout/`, {
        method: "POST",
        credentials: "include",
      }).catch(() => null);
    } finally {
      clearAdminTokens();
      setAdminUser(null);
      if (typeof window !== "undefined") {
        window.location.replace("/login?mode=admin");
      }
    }
  }, []);

  const employeeLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsLoggingOut(true);

    const refresh = getEmployeeRefreshToken();
    try {
      if (refresh) {
        await fetch(`${API_URL}/api/logout/blacklist/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ refresh_token: refresh }),
        }).catch(() => null);
      }
      await fetch(`${API_URL}/api/logout/`, {
        method: "POST",
        credentials: "include",
      }).catch(() => null);
    } finally {
      clearEmployeeTokens();
      setEmployeeUser(null);
      if (typeof window !== "undefined") {
        window.location.replace("/login?mode=employee");
      }
    }
  }, []);

  const logout = useCallback(
    async (role) => {
      let targetRole = role;
      if (!targetRole) {
        const scope = getPanelScope();
        if (scope === "admin" || scope === "employee") {
          targetRole = scope;
        } else {
          const hasAdmin = Boolean(adminUser || getAdminAccessToken());
          const hasEmployee = Boolean(employeeUser || getEmployeeAccessToken());
          if (hasAdmin && !hasEmployee) {
            targetRole = "admin";
          } else if (hasEmployee && !hasAdmin) {
            targetRole = "employee";
          } else if (hasAdmin && hasEmployee) {
            targetRole = employeeUser ? "employee" : "admin";
          } else {
            targetRole = "admin";
          }
        }
      }
      if (targetRole === "admin") {
        await adminLogout();
      } else {
        await employeeLogout();
      }
    },
    [adminLogout, employeeLogout, adminUser, employeeUser]
  );

  // --------------------------------------------------------------------------
  // Refreshes
  // --------------------------------------------------------------------------
  const refreshAdminUser = useCallback(async () => {
    await fetchAdminUser();
  }, [fetchAdminUser]);

  const refreshEmployeeUser = useCallback(async () => {
    await fetchEmployeeUser();
  }, [fetchEmployeeUser]);

  const refreshUser = useCallback(
    async (role) => {
      const resolvedRole =
        role || getPanelScope();
      if (resolvedRole === "admin") {
        await fetchAdminUser();
      } else if (resolvedRole === "employee") {
        await fetchEmployeeUser();
      } else {
        await Promise.all([fetchAdminUser(), fetchEmployeeUser()]);
      }
    },
    [fetchAdminUser, fetchEmployeeUser]
  );

  // --------------------------------------------------------------------------
  // Initial Mount & Storage Event Listeners
  // --------------------------------------------------------------------------
  useEffect(() => {
    // Purge legacy shared keys on startup so they cannot bleed across panels
    cleanLegacyAuthData();

    // Initial load for both roles
    const adminToken = getAdminAccessToken();
    const employeeToken = getEmployeeAccessToken();

    if (adminToken) {
      fetchAdminUser(adminToken);
    } else {
      setAdminLoading(false);
    }

    if (employeeToken) {
      fetchEmployeeUser(employeeToken);
    } else {
      setEmployeeLoading(false);
    }

    const onStorage = (e) => {
      if (e.key === ADMIN_ACCESS_KEY) {
        fetchAdminUser();
      } else if (e.key === EMPLOYEE_ACCESS_KEY) {
        fetchEmployeeUser();
      }
    };

    const onAuthChanged = () => {
      const aTok = getAdminAccessToken();
      const eTok = getEmployeeAccessToken();
      if (aTok) fetchAdminUser(aTok);
      else {
        setAdminUser(null);
        setAdminLoading(false);
      }
      if (eTok) fetchEmployeeUser(eTok);
      else {
        setEmployeeUser(null);
        setEmployeeLoading(false);
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("authChanged", onAuthChanged);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("authChanged", onAuthChanged);
    };
  }, [fetchAdminUser, fetchEmployeeUser]);

  // --------------------------------------------------------------------------
  // Active Context Resolution
  // --------------------------------------------------------------------------
  const currentScope = getPanelScope();

  const user = useMemo(() => {
    if (currentScope === "admin") return adminUser;
    if (currentScope === "employee") return employeeUser;
    return adminUser || employeeUser || null;
  }, [currentScope, adminUser, employeeUser]);

  const loading = useMemo(() => {
    if (currentScope === "admin") return adminLoading;
    if (currentScope === "employee") return employeeLoading;
    return adminLoading && employeeLoading;
  }, [currentScope, adminLoading, employeeLoading]);

  const contextValue = useMemo(
    () => ({
      user,
      loading,
      isLoggingOut,
      adminUser,
      employeeUser,
      adminLoading,
      employeeLoading,
      login,
      adminLogin,
      employeeLogin,
      logout,
      adminLogout,
      employeeLogout,
      refreshUser,
      refreshAdminUser,
      refreshEmployeeUser,
    }),
    [
      user,
      loading,
      isLoggingOut,
      adminUser,
      employeeUser,
      adminLoading,
      employeeLoading,
      login,
      adminLogin,
      employeeLogin,
      logout,
      adminLogout,
      employeeLogout,
      refreshUser,
      refreshAdminUser,
      refreshEmployeeUser,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  return useContext(AuthContext);
}
