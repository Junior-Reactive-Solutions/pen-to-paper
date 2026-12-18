import { CheckCircle, DeviceMobile, LockSimple } from "@phosphor-icons/react";
import { detectNetwork, normalizeUgPhone, type Network } from "@ptp/shared";
import { Icon } from "@ptp/ui/Icon";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { BTN_PRIMARY, FIELD } from "../features/ui";
import { api, ApiError } from "../lib/http";
import { formatPrice } from "../lib/public";
import { useAccount } from "../lib/session";

interface Payment {
  id: string;
  status: "pending" | "successful" | "failed";
  amount: number;
  currency: string;
  network: Network;
  phoneHint: string;
  reason: string | null;
}

const NETWORKS: { id: Network; label: string }[] = [
  { id: "mtn", label: "MTN MoMo" },
  { id: "airtel", label: "Airtel Money" },
];
const POLL_MS = 2500;
const GIVE_UP_MS = 3 * 60_000;

/**
 * Unlocks a paid book with mobile money. The reader types a number, a PIN prompt goes to their
 * phone through the payment aggregator, and the page waits for the server to confirm. Nothing
 * unlocks on the browser's word alone.
 */
export function Paywall({
  bookId,
  title,
  priceCents,
  currency,
  compact = false,
}: {
  bookId: string;
  title: string;
  priceCents: number;
  currency: string;
  compact?: boolean;
}) {
  const me = useAccount();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  // The reader's own pick wins; until then the network is read from the number.
  const [picked, setPicked] = useState<Network | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const price = formatPrice(priceCents, currency);

  const typed = normalizeUgPhone(phone);
  const network: Network | null = picked ?? (typed ? detectNetwork(typed) : null);

  // While the prompt is on the phone, ask the server how it stands.
  useEffect(() => {
    if (payment?.status !== "pending") return;
    const started = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - started > GIVE_UP_MS) {
        clearInterval(timer);
        setError(
          "No answer from the phone yet. If you approved it, the book will unlock shortly; refresh in a minute.",
        );
        return;
      }
      try {
        const p = await api<Payment>(`/billing/payments/${payment.id}`);
        if (p.status !== "pending") {
          clearInterval(timer);
          setPayment(p);
          if (p.status === "successful")
            void queryClient.invalidateQueries({ queryKey: ["public"] });
        }
      } catch {
        /* a dropped poll is fine; the next one tries again */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [payment, queryClient]);

  async function pay(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const msisdn = normalizeUgPhone(phone);
    if (!msisdn) return setError("Enter a Uganda mobile number, like 0772 123456.");
    if (!network) return setError("Choose MTN or Airtel for this number.");
    setBusy(true);
    try {
      setPayment(
        await api<Payment>("/billing/checkout", {
          method: "POST",
          body: { bookId, phone: msisdn, network },
        }),
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409)
        void queryClient.invalidateQueries({ queryKey: ["public"] });
      else setError(err instanceof Error ? err.message : "The payment could not start.");
    } finally {
      setBusy(false);
    }
  }

  const frame = `rounded-card border border-sepia-line bg-page shadow-card ${compact ? "p-5" : "p-6 sm:p-8"}`;
  const head = (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sepia-wash text-sepia">
        <Icon icon={LockSimple} weight="duotone" />
      </span>
      <div>
        <h2 className="font-heading text-heading font-semibold italic text-ink">
          Read the whole of {title}
        </h2>
        <p className="mt-0.5 text-small text-sepia">
          The free chapters are yours to enjoy. Unlock every chapter for {price}, paid once with
          mobile money.
        </p>
      </div>
    </div>
  );

  if (!me.isPending && !me.data) {
    const next = encodeURIComponent(location.pathname);
    return (
      <section aria-label="Unlock this book" className={frame}>
        {head}
        <p className="mt-4 text-small text-sepia">
          A free reader account keeps your purchase safe on any device.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to={`/register?next=${next}`} className={BTN_PRIMARY}>
            Create an account
          </Link>
          <Link
            to={`/sign-in?next=${next}`}
            className="inline-flex items-center rounded-control px-3 py-2 text-small font-medium text-ink underline decoration-sepia-line underline-offset-4"
          >
            I already have one
          </Link>
        </div>
      </section>
    );
  }

  if (payment?.status === "successful")
    return (
      <section aria-live="polite" className={frame}>
        <p className="flex items-center gap-2 font-heading text-heading italic text-ink">
          <Icon icon={CheckCircle} weight="fill" />
          Paid. The whole book is yours.
        </p>
        <p className="mt-1 text-small text-sepia">Opening the chapter…</p>
      </section>
    );

  if (payment?.status === "pending")
    return (
      <section aria-live="polite" aria-busy="true" className={frame}>
        <p className="flex items-center gap-2 font-heading text-heading italic text-ink">
          <Icon icon={DeviceMobile} className="animate-pulse motion-reduce:animate-none" />
          Check your phone
        </p>
        <p className="mt-2 text-body text-sepia">
          An {payment.network === "mtn" ? "MTN MoMo" : "Airtel Money"} prompt for {price} is on its
          way to {payment.phoneHint}. Enter your PIN to finish. This page will open the book as soon
          as the payment is confirmed.
        </p>
        {error && <p className="mt-3 text-small text-ink">{error}</p>}
      </section>
    );

  return (
    <section aria-label="Unlock this book" className={frame}>
      {head}
      <form onSubmit={pay} className="mt-5 grid gap-4">
        {payment?.status === "failed" && (
          <p role="alert" className="text-small text-ink">
            {payment.reason ?? "The payment did not go through."} Nothing was charged. You can try
            again.
          </p>
        )}
        <label className="block text-small font-medium text-sepia">
          Mobile money number
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0772 123456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={`mt-1.5 ${FIELD}`}
          />
        </label>
        <fieldset>
          <legend className="text-small font-medium text-sepia">Network</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {NETWORKS.map((n) => (
              <label
                key={n.id}
                className="flex cursor-pointer items-center gap-2 rounded-control border border-sepia-line px-3 py-2 text-small text-ink has-[:checked]:border-ink has-[:checked]:bg-sepia-wash"
              >
                <input
                  type="radio"
                  name="network"
                  value={n.id}
                  checked={network === n.id}
                  onChange={() => setPicked(n.id)}
                  className="accent-[var(--ink)]"
                />
                {n.label}
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-small text-ink">
            {error}
          </p>
        )}
        <div>
          <button type="submit" disabled={busy} className={BTN_PRIMARY}>
            {busy ? "Sending the prompt…" : `Pay ${price}`}
          </button>
          <p className="mt-2 text-caption text-sepia-muted">
            You will confirm on your own phone. Pen to Paper never sees your PIN.
          </p>
        </div>
      </form>
    </section>
  );
}
