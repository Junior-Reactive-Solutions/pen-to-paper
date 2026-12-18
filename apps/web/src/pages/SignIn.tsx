import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router";
import { NibMark } from "../components/NibMark";
import { usePageMeta } from "../hooks/usePageMeta";
import { fetchMe, signIn, signUp } from "../lib/session";

const FIELD =
  "mt-1.5 w-full rounded-control border border-sepia-line bg-page px-3 py-2.5 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const LINK =
  "font-medium text-ink underline decoration-sepia-line decoration-2 underline-offset-4 hover:decoration-ink";

/** Only same-site paths, so a crafted link cannot send someone elsewhere after signing in. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function AuthPage({ mode }: { mode: "sign-in" | "register" }) {
  const registering = mode === "register";
  usePageMeta({
    title: `${registering ? "Create an account" : "Sign in"} | Pen to Paper`,
    noindex: true,
  });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = registering
      ? await signUp(name.trim(), email.trim(), password)
      : await signIn(email.trim(), password);
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      return;
    }
    // Forget "signed out", then send each kind of account to its own front door.
    queryClient.removeQueries({ queryKey: ["me"] });
    const me = await fetchMe().catch(() => null);
    queryClient.setQueryData(["me"], me);
    setBusy(false);
    navigate(next ?? (me?.role === "author" ? "/studio" : "/"));
  }

  const swap = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-5 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5 text-ink">
          <NibMark className="size-8" />
          <span className="font-heading text-heading font-semibold italic">Pen to Paper</span>
        </Link>
        <form
          onSubmit={submit}
          className="rounded-card border border-sepia-line bg-page p-6 shadow-card"
        >
          <h1 className="font-heading text-title font-semibold text-ink">
            {registering ? "Create a reader account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-small text-sepia">
            {registering
              ? "Keep your place in every book, and unlock full novels when they are for sale."
              : "Sign in to read, or to write if this is the author’s account."}
          </p>
          {registering && (
            <label className="mt-5 block text-small font-medium text-sepia">
              Your name
              <input
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={FIELD}
              />
            </label>
          )}
          <label
            className={`${registering ? "mt-4" : "mt-5"} block text-small font-medium text-sepia`}
          >
            Email
            <input
              type="email"
              autoComplete={registering ? "email" : "username"}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="mt-4 block text-small font-medium text-sepia">
            Password
            <input
              type="password"
              autoComplete={registering ? "new-password" : "current-password"}
              required
              minLength={registering ? 10 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={FIELD}
            />
            {registering && (
              <span className="mt-1 block text-caption text-sepia-muted">
                At least 10 characters.
              </span>
            )}
          </label>
          {error && (
            <p role="alert" className="mt-4 text-small text-ink">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-control bg-ink px-4 py-3 text-body font-medium text-paper hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60"
          >
            {busy
              ? registering
                ? "Making your account"
                : "Signing in"
              : registering
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-center text-small text-sepia">
          {registering ? (
            <>
              Already have an account?{" "}
              <Link to={`/sign-in${swap}`} className={LINK}>
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link to={`/register${swap}`} className={LINK}>
                Create a reader account
              </Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}

export const SignIn = () => <AuthPage mode="sign-in" />;
export const Register = () => <AuthPage mode="register" />;
