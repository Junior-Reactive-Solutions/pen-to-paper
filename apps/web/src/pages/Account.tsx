import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router";
import { usePageMeta } from "../hooks/usePageMeta";
import { changePassword, updateName, useAccount } from "../lib/session";

const FIELD =
  "mt-1.5 w-full rounded-control border border-sepia-line bg-page px-3 py-2.5 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const BUTTON =
  "rounded-control bg-ink px-4 py-2.5 text-small font-medium text-paper hover:bg-ink-soft disabled:opacity-60";

function NameForm({ name }: { name: string }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(name);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const r = await updateName(value);
    setBusy(false);
    if (r.ok) {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      setNote({ ok: true, text: "Saved." });
    } else setNote({ ok: false, text: r.message });
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-card border border-sepia-line bg-page p-6 shadow-card"
    >
      <h2 className="font-heading text-heading font-semibold text-ink">Your name</h2>
      <p className="mt-1 text-small text-sepia">
        This is how you are greeted and what shows on your account menu.
      </p>
      <label className="mt-4 block text-small font-medium text-sepia">
        Name
        <input
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={FIELD}
        />
      </label>
      {note && (
        <p role={note.ok ? "status" : "alert"} className="mt-3 text-small text-ink">
          {note.text}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${BUTTON} mt-4`}>
        {busy ? "Saving" : "Save name"}
      </button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNote(null);
    if (next !== again) return setNote({ ok: false, text: "The two new passwords do not match." });
    if (next === current)
      return setNote({ ok: false, text: "Choose a password different from the current one." });
    setBusy(true);
    const r = await changePassword(current, next);
    setBusy(false);
    if (r.ok) {
      setCurrent("");
      setNext("");
      setAgain("");
      setNote({ ok: true, text: "Password changed. Other devices have been signed out." });
    } else setNote({ ok: false, text: r.message });
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-card border border-sepia-line bg-page p-6 shadow-card"
    >
      <h2 className="font-heading text-heading font-semibold text-ink">Password</h2>
      <p className="mt-1 text-small text-sepia">
        Changing it signs you out everywhere else. Use at least 10 characters.
      </p>
      <label className="mt-4 block text-small font-medium text-sepia">
        Current password
        <input
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="mt-4 block text-small font-medium text-sepia">
        New password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="mt-4 block text-small font-medium text-sepia">
        New password again
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          value={again}
          onChange={(e) => setAgain(e.target.value)}
          className={FIELD}
        />
      </label>
      {note && (
        <p role={note.ok ? "status" : "alert"} className="mt-3 text-small text-ink">
          {note.text}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${BUTTON} mt-4`}>
        {busy ? "Changing" : "Change password"}
      </button>
    </form>
  );
}

/** Where a signed-in reader or the author updates their own details. */
export function Account() {
  usePageMeta({ title: "Your account | Pen to Paper", noindex: true });
  const me = useAccount();
  if (me.isPending) return <p className="p-6 text-sepia">One moment...</p>;
  if (!me.data) return <Navigate to="/sign-in?next=/account" replace />;
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="font-heading text-title font-semibold text-ink">Your account</h1>
      <p className="mt-1 text-small text-sepia">
        {me.data.email} · {me.data.role === "author" ? "Author" : "Reader"}
      </p>
      <div className="mt-6 grid gap-6">
        <NameForm key={me.data.name} name={me.data.name} />
        <PasswordForm />
      </div>
      <p className="mt-6 text-small">
        <Link
          to="/"
          className="font-medium text-ink underline decoration-sepia-line decoration-2 underline-offset-4"
        >
          Back to reading
        </Link>
      </p>
    </main>
  );
}
