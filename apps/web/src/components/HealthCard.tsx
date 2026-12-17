import { useQuery } from "@tanstack/react-query";
import { CheckCircle, CircleNotch, Database, Plugs, WarningCircle } from "@phosphor-icons/react";
import { fetchHealth } from "../lib/api";
import { Card } from "./Card";

function formatUptime(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-sepia-line/70 py-2 last:border-0">
      <dt className="text-sm text-sepia-muted">{label}</dt>
      <dd className="text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}

export function HealthCard() {
  const { data, isPending, isError, dataUpdatedAt } = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 5000,
  });

  let tone = "text-sepia-muted";
  let label = "Checking";
  let Icon = CircleNotch;
  if (data?.status === "ok") {
    tone = "text-ink";
    label = "Connected";
    Icon = CheckCircle;
  } else if (data?.status === "degraded") {
    tone = "text-danger";
    label = "Database offline";
    Icon = WarningCircle;
  } else if (isError) {
    tone = "text-danger";
    label = "API offline";
    Icon = Plugs;
  }

  return (
    <Card
      title="Studio connection"
      icon={<Database size={22} weight="duotone" />}
      aside={
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-sepia-wash px-3 py-1 text-sm font-medium ${tone}`}
          role="status"
          aria-live="polite"
        >
          <Icon
            size={16}
            weight="fill"
            className={isPending ? "animate-spin" : ""}
            aria-hidden="true"
          />
          {label}
        </span>
      }
    >
      {isPending ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading connection status">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-5 animate-pulse rounded-md bg-sepia-wash" />
          ))}
        </div>
      ) : data ? (
        <dl>
          <Row label="API version" value={data.version} />
          <Row label="Database" value={data.db.ok ? "Reachable" : "Not reachable"} />
          <Row
            label="Database response"
            value={data.db.latencyMs === null ? "None" : `${data.db.latencyMs} ms`}
          />
          <Row
            label="Migrations applied"
            value={data.db.migrations === null ? "Unknown" : String(data.db.migrations)}
          />
          <Row label="API running for" value={formatUptime(data.uptimeSeconds)} />
          <Row label="Last checked" value={new Date(dataUpdatedAt).toLocaleTimeString()} />
        </dl>
      ) : (
        <p className="text-sm leading-relaxed text-sepia">
          The API isn't answering. Start it with{" "}
          <code className="rounded bg-sepia-wash px-1.5 py-0.5">pnpm dev</code> and the database
          with <code className="rounded bg-sepia-wash px-1.5 py-0.5">pnpm db:up</code>. This page
          checks again every few seconds.
        </p>
      )}
    </Card>
  );
}
