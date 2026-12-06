import { supabase } from "../lib/supabase";
import { navigate } from "../router";

export type Role = "seller" | "admin";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  country: string | null;
  role: Role;
  created_at: string;
}

interface AuthState {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  loading: boolean;
  /** The account has a verified authenticator app (two-step verification on). */
  mfaOn: boolean;
  /** Password accepted but the app's code not entered yet: not signed in until it is. */
  mfaPending: boolean;
}

const state: AuthState = { userId: null, email: null, profile: null, loading: true, mfaOn: false, mfaPending: false };
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

/** Subscribe to auth/profile changes (sign in, sign out, initial session load). */
export function onAuthChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error) {
    console.error(error);
    return null;
  }
  return data as Profile;
}

async function refreshState(): Promise<void> {
  const wasLoading = state.loading;
  const prevUserId = state.userId;
  const prevRole = state.profile?.role ?? null;
  const prevPending = state.mfaPending;

  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (session?.user) {
    state.userId = session.user.id;
    state.email = session.user.email ?? null;
    state.profile = await loadProfile(session.user.id);
    const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    state.mfaOn = level?.nextLevel === "aal2";
    state.mfaPending = state.mfaOn && level?.currentLevel !== "aal2";
  } else {
    state.userId = null;
    state.email = null;
    state.profile = null;
    state.mfaOn = false;
    state.mfaPending = false;
  }
  state.loading = false;

  // Only re-render the app when auth actually changed (e.g. signUp() before email
  // confirmation leaves the visitor anonymous) — otherwise a full router re-render
  // would blow away whatever page-local UI state the caller is about to update
  // (e.g. register.ts swapping the form for a "check your email" message).
  const roleChanged = prevRole !== (state.profile?.role ?? null);
  if (wasLoading || prevUserId !== state.userId || roleChanged || prevPending !== state.mfaPending) notify();
}

supabase.auth.onAuthStateChange(() => {
  void refreshState();
});

const initialLoad = refreshState();

/** True once the initial session check (and profile fetch, if any) has completed. */
export function isAuthReady(): boolean {
  return !state.loading;
}

export function waitForAuth(): Promise<void> {
  return initialLoad;
}

export function getCurrentProfile(): Profile | null {
  return state.profile;
}

export function getCurrentUserId(): string | null {
  return state.userId;
}

export function getCurrentEmail(): string | null {
  return state.email;
}

/** Signed in, two-step verification included when the account has it. */
export function isAuthenticated(): boolean {
  return state.userId !== null && !state.mfaPending;
}

export function isAdmin(): boolean {
  return isAuthenticated() && state.profile?.role === "admin";
}

/** The password was accepted and the authenticator app's code is still due. */
export function needsMfaCode(): boolean {
  return state.userId !== null && state.mfaPending;
}

export function mfaEnabled(): boolean {
  return state.mfaOn;
}

/**
 * Tells the owner on Telegram about a sign-in step (api/telegram-setup.ts). Never blocks
 * or breaks the sign-in: a failure here is only logged.
 */
export async function reportAuthEvent(event: "signin" | "mfa" | "enrolled"): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token || location.hostname === "localhost") return;
    await fetch("/api/telegram-setup", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "auth-event", event }),
      keepalive: true
    });
  } catch (error) {
    console.error(error);
  }
}

async function verifiedTotpId(): Promise<string | null> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return null;
  return data.totp.find((f) => f.status === "verified")?.id ?? null;
}

/** Second step of the sign-in: the 6-digit code from the authenticator app. */
export async function verifyMfaCode(code: string): Promise<{ error: string | null }> {
  const factorId = await verifiedTotpId();
  if (!factorId) return { error: "no-factor" };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: error.message };
  await refreshState();
  void reportAuthEvent("mfa");
  return { error: null };
}

export interface MfaEnrollment {
  factorId: string;
  /** An SVG data URL of the QR code to scan. */
  qr: string;
  /** The same key as text, for typing into the app by hand. */
  secret: string;
}

/** Starts switching on two-step verification: a new authenticator-app factor to scan. */
export async function startMfaEnroll(): Promise<MfaEnrollment | { error: string }> {
  // A half-finished earlier attempt would block a new one.
  const { data: list } = await supabase.auth.mfa.listFactors();
  for (const factor of list?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `HADARA ${Date.now()}` });
  if (error || !data || data.type !== "totp") return { error: error?.message ?? "enroll" };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Finishes it with the first code the app shows; the session becomes aal2. */
export async function finishMfaEnroll(factorId: string, code: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: error.message };
  await refreshState();
  void reportAuthEvent("enrolled");
  return { error: null };
}

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  country: string;
}

export async function signUp(params: SignUpParams): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: { full_name: params.fullName, phone: params.phone, country: params.country }
    }
  });
  if (error) return { error: error.message };
  await refreshState();
  return { error: null };
}

export async function signIn(email: string, password: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  await refreshState();
  void reportAuthEvent("signin");
  return { error: null };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  await refreshState();
  navigate("/");
}

/**
 * While the saved session is still loading (a protected page opened straight from a link
 * or refreshed), show nothing yet: the router re-renders once it has loaded, and only then
 * do the guards below decide whether to redirect.
 */
function waitingForAuth(main: HTMLElement): boolean {
  if (isAuthReady()) return false;
  main.innerHTML = "";
  return true;
}

/** Call at the top of a protected page's render function. Returns false and redirects if the guard fails. */
export function requireAuth(main: HTMLElement): boolean {
  if (waitingForAuth(main)) return false;
  if (isAuthenticated()) return true;
  // Includes a password-only session of an account with two-step verification: the
  // login page asks for the code.
  main.innerHTML = "";
  navigate("/login");
  return false;
}

export function requireAdmin(main: HTMLElement): boolean {
  if (waitingForAuth(main)) return false;
  if (isAuthenticated() && isAdmin()) return true;
  main.innerHTML = "";
  navigate(isAuthenticated() ? "/account" : "/login");
  return false;
}
