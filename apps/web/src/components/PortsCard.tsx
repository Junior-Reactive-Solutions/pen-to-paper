import { HardDrives } from "@phosphor-icons/react";
import { PORT_ROWS } from "../data/roadmap";
import { Card } from "./Card";

export function PortsCard() {
  return (
    <Card title="Local ports" icon={<HardDrives size={22} weight="duotone" />}>
      <p className="mb-3 text-sm leading-relaxed text-sepia">
        Everything for this project lives on the 78xx series, so it never clashes with your other
        projects.
      </p>
      <dl>
        {PORT_ROWS.map((r) => (
          <div
            key={r.port}
            className="flex items-baseline justify-between border-b border-sepia-line/70 py-2 last:border-0"
          >
            <dt className="text-sm text-sepia-muted">{r.name}</dt>
            <dd className="font-mono text-sm font-medium text-ink">{r.port}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
