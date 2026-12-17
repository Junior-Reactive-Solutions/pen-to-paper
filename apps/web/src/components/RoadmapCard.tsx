import { CheckCircle, Circle, CircleDashed, Path } from "@phosphor-icons/react";
import { PHASES, PHASE_ZERO_CHECKS, type StepState } from "../data/roadmap";
import { Card } from "./Card";

function StateIcon({ state }: { state: StepState }) {
  if (state === "done")
    return <CheckCircle size={20} weight="fill" className="text-ink" aria-label="Done" />;
  if (state === "doing")
    return <CircleDashed size={20} weight="bold" className="text-sepia" aria-label="In progress" />;
  return <Circle size={20} className="text-sepia-line" aria-label="Not started" />;
}

export function RoadmapCard() {
  const done = PHASE_ZERO_CHECKS.filter((c) => c.state === "done").length;
  return (
    <Card
      title="Roadmap"
      icon={<Path size={22} weight="duotone" />}
      aside={
        <span className="rounded-full bg-sepia-wash px-3 py-1 text-sm font-medium text-sepia">
          Phase 0: {done} of {PHASE_ZERO_CHECKS.length}
        </span>
      }
      className="lg:col-span-2"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sepia-muted">
            Foundations
          </h3>
          <ul className="space-y-2">
            {PHASE_ZERO_CHECKS.map((c) => (
              <li key={c.label} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 shrink-0">
                  <StateIcon state={c.state} />
                </span>
                <span className={c.state === "done" ? "text-ink" : "text-sepia"}>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sepia-muted">
            The whole journey
          </h3>
          <ol className="space-y-2">
            {PHASES.map((p) => (
              <li key={p.id} className="flex items-start gap-2.5 text-sm">
                <span
                  className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    p.state === "doing" ? "bg-ink text-paper" : "bg-sepia-wash text-sepia"
                  }`}
                >
                  {p.id}
                </span>
                <span>
                  <span
                    className={`font-medium ${p.state === "doing" ? "text-ink" : "text-sepia"}`}
                  >
                    {p.name}
                  </span>
                  <span className="block text-sepia-muted">{p.summary}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Card>
  );
}
