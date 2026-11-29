"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type BrontoUserRole = "worker" | "company" | "partner" | "instructor" | "admin";

export interface VerificationStates {
  verif1Registered: boolean;
  verif2Identity: boolean;
  verif3TheoryCompleted: boolean;
  verif4PracticeLogged: boolean;
  verif5PracticalPassed: boolean;
  verif6ExternalCert: boolean;
}

export interface PrivacyConsentsState {
  consentDataTreatment: boolean;
  consentPublicDirectory: boolean;
  consentPublicPhoto: boolean;
  consentShareContact: boolean;
  consentPublicPassport: boolean;
  policyVersion: string;
  acceptedAt?: string;
  updatedAt?: string;
}

export interface OperatorProfileSummary {
  publicCode: string;
  occupationalCategory: string;
  headline: string | null;
  yearsExperience: number;
  specialties: string[];
  operatedEquipment: string[];
  availabilityStatus: "disponible" | "empleado_abierto" | "no_disponible";
  contractModality: string;
  verificationStates: VerificationStates;
  updatedAt?: string;
}

export interface AuthenticatedAccount {
  id: string;
  email: string;
  role: BrontoUserRole;
  fullName: string;
  companyName: string | null;
  nitOrDocType: string;
  documentMasked: string | null;
  hasPhone: boolean;
  city: string;
  department: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: "worker" | "company" | "partner" | "instructor";
  companyName?: string;
  nitOrDocType?: string;
  documentNumber?: string;
  phone?: string;
  city?: string;
  department?: string;
  occupationalCategory?: string;
  consentDataTreatment: boolean;
  consentPublicDirectory?: boolean;
  consentPublicPhoto?: boolean;
  consentShareContact?: boolean;
  consentPublicPassport?: boolean;
}

interface ClientAuthContextType {
  account: AuthenticatedAccount | null;
  /** Alias retrocompatible para cabeceras y vistas existentes */
  user: {
    id: string;
    role: BrontoUserRole;
    fullName: string;
    companyName: string;
    email: string;
    city: string;
    department: string;
    documentMasked: string | null;
  } | null;
  consents: PrivacyConsentsState | null;
  operatorProfile: OperatorProfileSummary | null;
  isLoggedIn: boolean;
  isLoadingSession: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; role?: BrontoUserRole; error?: string }>;
  register: (
    data: RegisterPayload
  ) => Promise<{ success: boolean; role?: BrontoUserRole; error?: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateConsents: (
    patch: Partial<
      Pick<
        PrivacyConsentsState,
        | "consentPublicDirectory"
        | "consentPublicPhoto"
        | "consentShareContact"
        | "consentPublicPassport"
      >
    >
  ) => Promise<{ success: boolean; error?: string }>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const TOKEN_STORAGE_KEY = "bronto_session_jwt_v1";

const ClientAuthContext = createContext<ClientAuthContextType | undefined>(undefined);

export const ClientAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<AuthenticatedAccount | null>(null);
  const [consents, setConsents] = useState<PrivacyConsentsState | null>(null);
  const [operatorProfile, setOperatorProfile] = useState<OperatorProfileSummary | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  const getStoredToken = (): string | null => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  };

  const setStoredToken = (token: string | null) => {
    try {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
      // Limpiar llave legacy de demostración anterior si existía
      localStorage.removeItem("bronto-client-user");
    } catch {}
  };

  const authFetch = useCallback(async (input: string, init: RequestInit = {}) => {
    const token = getStoredToken();
    const headers = new Headers(init.headers || {});
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(input, {
      ...init,
      headers,
      credentials: "same-origin",
    });
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await authFetch("/api/auth/me");
      if (!res.ok) {
        setAccount(null);
        setConsents(null);
        setOperatorProfile(null);
        return;
      }
      const data = await res.json();
      if (data.authenticated && data.user) {
        setAccount(data.user);
        setConsents(data.consents || null);
        setOperatorProfile(data.operatorProfile || null);
      } else {
        setAccount(null);
        setConsents(null);
        setOperatorProfile(null);
        setStoredToken(null);
      }
    } catch {
      // En modo estático sin función activa o sin red no inventamos sesión ficticia
    } finally {
      setIsLoadingSession(false);
    }
  }, [authFetch]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          success: false,
          error: data.error || "No fue posible iniciar sesión con esas credenciales.",
        };
      }
      if (data.token) setStoredToken(data.token);
      setAccount(data.user);
      setConsents(data.consents || null);
      setOperatorProfile(data.operatorProfile || null);
      return { success: true, role: data.user?.role as BrontoUserRole };
    } catch {
      return {
        success: false,
        error: "No se pudo conectar con el servicio de autenticación. Verifica tu conexión.",
      };
    }
  };

  const register = async (payload: RegisterPayload) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          success: false,
          error: data.error || "No fue posible completar el registro.",
        };
      }
      if (data.token) setStoredToken(data.token);
      setAccount(data.user);
      setConsents(data.consents || null);
      setOperatorProfile(data.operatorProfile || null);
      return { success: true, role: data.user?.role as BrontoUserRole };
    } catch {
      return {
        success: false,
        error: "No se pudo conectar con el servidor de registro.",
      };
    }
  };

  const logout = async () => {
    try {
      await authFetch("/api/auth/logout", { method: "POST" });
    } catch {}
    setStoredToken(null);
    setAccount(null);
    setConsents(null);
    setOperatorProfile(null);
  };

  const updateConsents = async (
    patch: Partial<
      Pick<
        PrivacyConsentsState,
        | "consentPublicDirectory"
        | "consentPublicPhoto"
        | "consentShareContact"
        | "consentPublicPassport"
      >
    >
  ) => {
    try {
      const res = await authFetch("/api/privacy/consents", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          success: false,
          error: data.error || "No fue posible actualizar tus preferencias de privacidad.",
        };
      }
      if (data.consents) setConsents(data.consents);
      return { success: true };
    } catch {
      return { success: false, error: "Error de conexión al actualizar consentimientos." };
    }
  };

  const compatUser = account
    ? {
        id: account.id,
        role: account.role,
        fullName: account.fullName,
        companyName: account.companyName || account.fullName,
        email: account.email,
        city: account.city,
        department: account.department,
        documentMasked: account.documentMasked,
      }
    : null;

  return (
    <ClientAuthContext.Provider
      value={{
        account,
        user: compatUser,
        consents,
        operatorProfile,
        isLoggedIn: Boolean(account),
        isLoadingSession,
        login,
        register,
        logout,
        refreshSession,
        updateConsents,
        authFetch,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
};

export const useClientAuth = () => {
  const context = useContext(ClientAuthContext);
  if (!context) {
    throw new Error("useClientAuth must be used within a ClientAuthProvider");
  }
  return context;
};
