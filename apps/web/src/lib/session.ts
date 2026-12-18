import { useQuery } from "@tanstack/react-query";

/** Sign-in calls. The session lives in an httpOnly cookie the browser sends by itself. */
export interface Account {
  id: string;
  email: string;
  name: string;
  /** Readers register themselves; the author's account is made by the seed script. */
  role: "reader" | "author";
}
/** Kept for the studio pages, which only ever see the author. */
export type Author = Account;

export async function fetchMe(signal?: AbortSignal): Promise<Account | null> {
  const res = await fetch("/api/account/me", { signal });
  if (res.status === 401 || res.status === 503) return null;
  if (!res.ok) throw new Error("Could not check the session.");
  return (await res.json()) as Account;
}

/** The signed-in account, shared by every page under one cache key. */
export const useAccount = () =>
  useQuery({ queryKey: ["me"], queryFn: ({ signal }) => fetchMe(signal), staleTime: 60_000 });

export type AuthResult = { ok: true } | { ok: false; message: string };

async function post(path: string, body: unknown, fallback: string): Promise<AuthResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true };
    if (res.status === 503)
      return { ok: false, message: "Accounts are not set up on this server yet." };
    if (res.status === 429)
      return { ok: false, message: "Too many tries. Wait a minute, then try again." };
    const data = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (data?.code === "USER_ALREADY_EXISTS" || data?.code?.includes("ALREADY_EXISTS"))
      return { ok: false, message: "An account with that email already exists. Try signing in." };
    if (data?.code === "PASSWORD_TOO_SHORT")
      return { ok: false, message: "Use at least 10 characters for the password." };
    return { ok: false, message: fallback };
  } catch {
    return { ok: false, message: "Pen to Paper could not be reached. Check your connection." };
  }
}

export const signIn = (email: string, password: string) =>
  post("/api/auth/sign-in/email", { email, password }, "That email and password do not match.");

export const signUp = (name: string, email: string, password: string) =>
  post(
    "/api/auth/sign-up/email",
    { name, email, password },
    "That account could not be made. Check the details and try again.",
  );

export async function signOut(): Promise<void> {
  await fetch("/api/auth/sign-out", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
}

export async function updateName(name: string): Promise<AuthResult> {
  try {
    const res = await fetch("/api/account/me", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, message: data?.error ?? "Your name could not be saved." };
  } catch {
    return { ok: false, message: "Pen to Paper could not be reached. Check your connection." };
  }
}

/** Changes the password and signs every other device out, so a stolen session stops working. */
export async function changePassword(current: string, next: string): Promise<AuthResult> {
  try {
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: true,
      }),
    });
    if (res.ok) return { ok: true };
    if (res.status === 429)
      return { ok: false, message: "Too many tries. Wait a few minutes, then try again." };
    const data = (await res.json().catch(() => null)) as { code?: string } | null;
    if (data?.code === "INVALID_PASSWORD")
      return { ok: false, message: "Your current password is not right." };
    if (data?.code === "PASSWORD_TOO_SHORT")
      return { ok: false, message: "Use at least 10 characters for the new password." };
    return { ok: false, message: "The password could not be changed." };
  } catch {
    return { ok: false, message: "Pen to Paper could not be reached. Check your connection." };
  }
}
