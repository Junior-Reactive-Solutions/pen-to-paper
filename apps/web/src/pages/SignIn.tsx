import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { NibMark } from "../components/NibMark";
import { usePageMeta } from "../hooks/usePageMeta";
import { signIn } from "../lib/session";

const FIELD =
  "mt-1.5 w-full rounded-control border border-sepia-line bg-page px-3 py-2.5 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function SignIn() {
  usePageMeta({ title: "Sign in | Pen to Paper", noindex: true });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signIn(email.trim(), password);
    setBusy(false);
    if (result.ok) {
      // Forget "signed out" so the studio does not send her straight back here.
      queryClient.removeQueries({ queryKey: ["me"] });
      navigate("/library");
    } else setError(result.message);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-5">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5 text-ink">
          <NibMark className="size-8" />
          <span className="font-heading text-heading font-semibold italic">Pen to Paper</span>
        </Link>
        <form
          onSubmit={submit}
          className="rounded-card border border-sepia-line bg-page p-6 shadow-card"
        >
          <h1 className="font-heading text-title font-semibold text-ink">Sign in to the studio</h1>
          <label className="mt-5 block text-small font-medium text-sepia">
            Email
            <input
              type="email"
              autoComplete="username"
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={FIELD}
            />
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
            {busy ? "Signing in" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
