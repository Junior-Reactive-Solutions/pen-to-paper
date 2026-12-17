/** Sign-in calls. The session lives in an httpOnly cookie the browser sends by itself. */
export interface Author {
  id: string;
  email: string;
  name: string;
}

export async function fetchMe(signal?: AbortSignal): Promise<Author | null> {
  const res = await fetch("/api/studio/me", { signal });
  if (res.status === 401 || res.status === 503) return null;
  if (!res.ok) throw new Error("Could not check the session.");
  return (await res.json()) as Author;
}

export type SignInResult = { ok: true } | { ok: false; message: string };

export async function signIn(email: string, password: string): Promise<SignInResult> {
  try {
    const res = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) return { ok: true };
    if (res.status === 503)
      return { ok: false, message: "Sign-in is not set up on this server yet." };
    if (res.status === 429)
      return { ok: false, message: "Too many tries. Wait a minute, then try again." };
    return { ok: false, message: "That email and password do not match." };
  } catch {
    return { ok: false, message: "The studio could not be reached. Check your connection." };
  }
}

export async function signOut(): Promise<void> {
  await fetch("/api/auth/sign-out", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
}
