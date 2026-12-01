"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { getPlayerStats, PlayerStats } from "../lib/player-stats";

export type AuthProviderKind = "google" | "discord" | "email";

export interface AuthUser {
  readonly id: string;
  readonly displayName: string;
  readonly provider: AuthProviderKind;
  readonly points: number;
  readonly rankLabel: string;
  readonly avatarUrl?: string;
}

export interface GuestSession {
  readonly guestId: string;
  readonly displayName: string;
}

export interface AuthModalState {
  readonly open: boolean;
  readonly reason: string | null;
  readonly hasDeferredAction: boolean;
}

export interface EmailLoginInput {
  readonly email: string;
  readonly password: string;
  readonly displayName?: string;
  readonly mode: "login" | "register";
}

export interface AuthContextValue {
  readonly user: AuthUser | null;
  readonly guestSession: GuestSession;
  readonly authModalState: AuthModalState;
  readonly openAuthModal: (reason?: string, onContinueAsGuest?: () => void) => void;
  readonly closeAuthModal: () => void;
  readonly continueAsGuest: () => void;
  readonly loginWithProvider: (provider: "google" | "discord") => Promise<AuthUser>;
  readonly loginWithEmail: (input: EmailLoginInput) => Promise<AuthUser>;
  readonly updateDisplayName: (name: string) => void;
  readonly logout: () => void;
}

interface InternalAuthState {
  readonly user: AuthUser | null;
  readonly guestSession: GuestSession;
  readonly authModalState: AuthModalState;
}

const GUEST_ID_STORAGE_KEY = "lt_guest_id";
const GUEST_NAME_STORAGE_KEY = "lt_guest_display_name";
const AUTH_USER_STORAGE_KEY = "lt_auth_user";
const AUTH_SESSION_TOKEN_STORAGE_KEY = "lt_auth_session_token";

const INITIAL_STATE: InternalAuthState = {
  user: null,
  guestSession: {
    guestId: "",
    displayName: ""
  },
  authModalState: {
    open: false,
    reason: null,
    hasDeferredAction: false
  }
};

let authState: InternalAuthState = INITIAL_STATE;
let hasHydratedStorage = false;
let deferredGuestCallback: (() => void) | null = null;
const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Isolate subscriber errors
    }
  });
}

function setAuthState(updater: (prev: InternalAuthState) => InternalAuthState): void {
  authState = updater(authState);
  emitChange();
}

function safeReadStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(key, value);
  } catch {
    // Ignore storage quota/security errors
  }
}

function safeRemoveStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function generateGuestId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `lt_g_${Date.now().toString(36)}_${rand}`;
}

function computeRankLabel(points: number): string {
  if (points >= 1700) return "Leyenda de Pulpería";
  if (points >= 1400) return "Maestro del Paño";
  if (points >= 1100) return "Tahúr de Arrabal";
  return "Parroquiano";
}

function computeFallbackUser(params: {
  guestId: string;
  provider: AuthProviderKind;
  displayName: string;
  email?: string;
  stats: PlayerStats;
}): AuthUser {
  const points = 1000 + params.stats.matchesWon * 25 + params.stats.envidos33Count * 15;
  const seed = params.email
    ? `${params.provider}_${params.email.toLowerCase()}`
    : `${params.provider}_${params.guestId}`;
  const compactHash = Array.from(seed)
    .reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 7)
    .toString(36);
  return {
    id: `usr_local_${compactHash}`,
    displayName: params.displayName,
    provider: params.provider,
    points,
    rankLabel: computeRankLabel(points)
  };
}

function ensureGuestSession(): GuestSession {
  const existingId =
    authState.guestSession.guestId || safeReadStorage(GUEST_ID_STORAGE_KEY) || generateGuestId();
  const existingName =
    authState.guestSession.displayName || safeReadStorage(GUEST_NAME_STORAGE_KEY) || "";
  safeWriteStorage(GUEST_ID_STORAGE_KEY, existingId);
  if (
    authState.guestSession.guestId !== existingId ||
    authState.guestSession.displayName !== existingName
  ) {
    setAuthState((prev) => ({
      ...prev,
      guestSession: {
        guestId: existingId,
        displayName: existingName
      }
    }));
  }
  return { guestId: existingId, displayName: existingName };
}

export function hydrateAuthFromStorage(): void {
  if (typeof window === "undefined" || hasHydratedStorage) return;
  hasHydratedStorage = true;

  let guestId = safeReadStorage(GUEST_ID_STORAGE_KEY);
  if (!guestId) {
    guestId = generateGuestId();
    safeWriteStorage(GUEST_ID_STORAGE_KEY, guestId);
  }
  const guestDisplayName = safeReadStorage(GUEST_NAME_STORAGE_KEY) || "";

  let persistedUser: AuthUser | null = null;
  const rawUser = safeReadStorage(AUTH_USER_STORAGE_KEY);
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser) as Partial<AuthUser>;
      if (
        typeof parsed.id === "string" &&
        typeof parsed.displayName === "string" &&
        (parsed.provider === "google" ||
          parsed.provider === "discord" ||
          parsed.provider === "email")
      ) {
        persistedUser = {
          id: parsed.id,
          displayName: parsed.displayName,
          provider: parsed.provider,
          points: typeof parsed.points === "number" ? parsed.points : 1000,
          rankLabel:
            typeof parsed.rankLabel === "string" ? parsed.rankLabel : "Parroquiano",
          avatarUrl: typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : undefined
        };
      }
    } catch {
      persistedUser = null;
    }
  }

  setAuthState((prev) => ({
    ...prev,
    user: persistedUser,
    guestSession: {
      guestId,
      displayName: guestDisplayName
    }
  }));
}

async function migrateGuestSession(params: {
  provider: AuthProviderKind;
  displayName: string;
  email?: string;
}): Promise<AuthUser> {
  const guest = ensureGuestSession();
  const stats = getPlayerStats();
  const cleanName = params.displayName.trim().slice(0, 24) || "Jugador";
  const serverUrl = process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:3001";

  let migratedUser: AuthUser | null = null;

  if (typeof fetch === "function") {
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), 3000)
      : null;

    try {
      const response = await fetch(`${serverUrl}/auth/migrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: guest.guestId,
          provider: params.provider,
          displayName: cleanName,
          ...(params.email ? { email: params.email } : {}),
          stats
        }),
        signal: controller?.signal
      });
      if (response.ok) {
        const payload = (await response.json()) as {
          success?: boolean;
          sessionToken?: string;
          user?: Partial<AuthUser>;
        };
        if (typeof payload?.sessionToken === "string" && payload.sessionToken.trim().length > 0) {
          safeWriteStorage(AUTH_SESSION_TOKEN_STORAGE_KEY, payload.sessionToken.trim());
        }
        if (payload?.success && payload.user?.id && payload.user.displayName) {
          migratedUser = {
            id: payload.user.id,
            displayName: payload.user.displayName,
            provider: payload.user.provider || params.provider,
            points: typeof payload.user.points === "number" ? payload.user.points : 1000,
            rankLabel: payload.user.rankLabel || "Parroquiano",
            avatarUrl: payload.user.avatarUrl
          };
        }
      }
    } catch {
      // Offline/local fallback below
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  const finalUser =
    migratedUser ??
    computeFallbackUser({
      guestId: guest.guestId,
      provider: params.provider,
      displayName: cleanName,
      email: params.email,
      stats
    });

  safeWriteStorage(AUTH_USER_STORAGE_KEY, JSON.stringify(finalUser));
  safeWriteStorage(GUEST_NAME_STORAGE_KEY, finalUser.displayName);

  const pendingCallback = deferredGuestCallback;
  deferredGuestCallback = null;

  setAuthState((prev) => ({
    ...prev,
    user: finalUser,
    guestSession: {
      ...guest,
      displayName: finalUser.displayName
    },
    authModalState: {
      open: false,
      reason: null,
      hasDeferredAction: false
    }
  }));

  pendingCallback?.();
  return finalUser;
}

export const authActions = {
  openAuthModal(reason?: string, onContinueAsGuest?: () => void): void {
    deferredGuestCallback = onContinueAsGuest ?? null;
    setAuthState((prev) => ({
      ...prev,
      authModalState: {
        open: true,
        reason: reason ?? null,
        hasDeferredAction: Boolean(onContinueAsGuest)
      }
    }));
  },

  closeAuthModal(): void {
    deferredGuestCallback = null;
    setAuthState((prev) => ({
      ...prev,
      authModalState: {
        open: false,
        reason: null,
        hasDeferredAction: false
      }
    }));
  },

  continueAsGuest(): void {
    const callback = deferredGuestCallback;
    deferredGuestCallback = null;
    setAuthState((prev) => ({
      ...prev,
      authModalState: {
        open: false,
        reason: null,
        hasDeferredAction: false
      }
    }));
    callback?.();
  },

  async loginWithProvider(provider: "google" | "discord"): Promise<AuthUser> {
    const guest = ensureGuestSession();
    const defaultName =
      guest.displayName.trim() ||
      (provider === "google" ? "Jugador Google" : "Jugador Discord");
    return migrateGuestSession({
      provider,
      displayName: defaultName
    });
  },

  async loginWithEmail(input: EmailLoginInput): Promise<AuthUser> {
    const email = input.email.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Ingresá un correo electrónico válido.");
    }
    if (!input.password || input.password.length < 6) {
      throw new Error("La contraseña debe tener al menos 6 caracteres.");
    }

    const guest = ensureGuestSession();
    const fallbackFromEmail = email.split("@")[0]?.slice(0, 20) || "Jugador";
    const resolvedName =
      input.displayName?.trim() || guest.displayName.trim() || fallbackFromEmail;

    return migrateGuestSession({
      provider: "email",
      displayName: resolvedName,
      email
    });
  },

  updateDisplayName(name: string): void {
    const trimmed = name.slice(0, 24);
    const guest = ensureGuestSession();
    safeWriteStorage(GUEST_NAME_STORAGE_KEY, trimmed);

    let nextUser = authState.user;
    if (nextUser && trimmed.trim()) {
      nextUser = {
        ...nextUser,
        displayName: trimmed.trim()
      };
      safeWriteStorage(AUTH_USER_STORAGE_KEY, JSON.stringify(nextUser));
    }

    setAuthState((prev) => ({
      ...prev,
      user: nextUser,
      guestSession: {
        ...guest,
        displayName: trimmed
      }
    }));
  },

  logout(): void {
    const token = safeReadStorage(AUTH_SESSION_TOKEN_STORAGE_KEY);
    safeRemoveStorage(AUTH_USER_STORAGE_KEY);
    safeRemoveStorage(AUTH_SESSION_TOKEN_STORAGE_KEY);
    if (token && typeof fetch === "function") {
      const serverUrl = process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:3001";
      void fetch(`${serverUrl}/auth/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: token })
      }).catch(() => {});
    }
    setAuthState((prev) => ({
      ...prev,
      user: null
    }));
  }
};

export function resetAuthForTesting(): void {
  hasHydratedStorage = false;
  deferredGuestCallback = null;
  authState = INITIAL_STATE;
  emitChange();
}

function subscribeAuth(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getAuthSnapshot(): InternalAuthState {
  return authState;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function useSharedAuthValue(): AuthContextValue {
  const snapshot = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthSnapshot
  );

  useEffect(() => {
    hydrateAuthFromStorage();
  }, []);

  return {
    user: snapshot.user,
    guestSession: snapshot.guestSession,
    authModalState: snapshot.authModalState,
    openAuthModal: authActions.openAuthModal,
    closeAuthModal: authActions.closeAuthModal,
    continueAsGuest: authActions.continueAsGuest,
    loginWithProvider: authActions.loginWithProvider,
    loginWithEmail: authActions.loginWithEmail,
    updateDisplayName: authActions.updateDisplayName,
    logout: authActions.logout
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const value = useSharedAuthValue();
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  const fallback = useSharedAuthValue();
  return ctx ?? fallback;
}
