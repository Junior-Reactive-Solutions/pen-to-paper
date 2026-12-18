import { CheckCircle, Circle, CircleDashed, Path } from "@phosphor-icons/react";
import { CURRENT_CHECKS, OPEN_ITEMS, PHASES, type Check, type StepState } from "../data/roadmap";
import { Card } from "./Card";

function StateIcon({ state }: { state: StepState }) {
  if (state === "done")
    return <CheckCircle size={20} weight="fill" className="text-ink" aria-label="Done" />;
  if (state === "doing")
    return <CircleDashed size={20} weight="bold" className="text-sepia" aria-label="In progress" />;
  return <Circle size={20} className="text-sepia-line" aria-label="Not started" />;
}

function Checklist({ items }: { items: Check[] }) {
  return (
    <ul className="space-y-2">
      {items.map((c) => (
        <li key={c.label} className="flex items-start gap-2.5 text-sm">
          <span className="mt-0.5 shrink-0">
            <StateIcon state={c.state} />
          </span>
          <span className={c.state === "done" ? "text-ink" : "text-sepia"}>
            {c.label}
            {c.owner && c.state !== "done" && (
              <span className="ml-1.5 rounded-full bg-sepia-wash px-2 py-0.5 text-xs text-sepia">
                {c.owner === "author" ? "needs you" : "in the build"}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RoadmapCard() {
  const done = PHASES.filter((p) => p.state === "done").length;
  const pct = Math.round((done / PHASES.length) * 100);
  const current = PHASES.find((p) => p.state === "doing");
  return (
    <Card
      title="Roadmap"
      icon={<Path size={22} weight="duotone" />}
      aside={
        <span className="rounded-full bg-sepia-wash px-3 py-1 text-sm font-medium text-sepia">
          {done} of {PHASES.length} phases built
        </span>
      }
      className="lg:col-span-2"
    >
      <div
        role="progressbar"
        aria-label="Phases built"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mb-6 h-2 overflow-hidden rounded-full bg-sepia-wash"
      >
        <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sepia-muted">
            The whole journey
          </h3>
          <ol className="space-y-2">
            {PHASES.map((p) => (
              <li key={p.id} className="flex items-start gap-2.5 text-sm">
                <span
                  className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    p.state === "doing"
                      ? "bg-ink text-paper"
                      : p.state === "done"
                        ? "bg-sepia text-paper"
                        : "bg-sepia-wash text-sepia"
                  }`}
                >
                  {p.id}
                </span>
                <span>
                  <span className={`font-medium ${p.state === "todo" ? "text-sepia" : "text-ink"}`}>
                    {p.name}
                    {p.state === "done" && <span className="sr-only"> (done)</span>}
                    {p.state === "doing" && <span className="sr-only"> (in progress)</span>}
                  </span>
                  <span className="block text-sepia-muted">{p.summary}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-6">
          {current && (
            <div>
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sepia-muted">
                Now: {current.name}
              </h3>
              <Checklist items={CURRENT_CHECKS} />
            </div>
          )}
          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sepia-muted">
              Before going public
            </h3>
            <Checklist items={OPEN_ITEMS} />
          </div>
        </div>
      </div>
    </Card>
  );
}
