import { Palette } from "@phosphor-icons/react";
import { Card } from "./Card";

const SHARES = [
  {
    key: "paper",
    label: "Paper",
    share: 60,
    bg: "bg-paper",
    note: "Desk, page and reading surface",
  },
  {
    key: "sepia",
    label: "Sepia",
    share: 30,
    bg: "bg-sepia",
    note: "Shelves, sidebar, text, borders",
  },
  { key: "ink", label: "Ink", share: 10, bg: "bg-ink", note: "Main buttons, headings, focus" },
] as const;

const SWATCHES = [
  { name: "Paper", hex: "#FCF5EC", cls: "bg-paper" },
  { name: "Seashell Pink", hex: "#F4E4D8", cls: "bg-sepia-wash" },
  { name: "Ecru", hex: "#E2CFBC", cls: "bg-sepia-line" },
  { name: "Sepia", hex: "#5E3F1B", cls: "bg-sepia" },
  { name: "Vandyke Brown", hex: "#493020", cls: "bg-vandyke" },
  { name: "Black", hex: "#1D1C21", cls: "bg-ink" },
  { name: "Corinthian Pink", hex: "#F1BCC4", cls: "bg-blush" },
] as const;

export function PaletteCard() {
  return (
    <Card title="Colour plan" icon={<Palette size={22} weight="duotone" />}>
      <div
        className="mb-3 flex h-10 overflow-hidden rounded-control border border-sepia-line"
        role="img"
        aria-label="Colour balance: 60 percent paper, 30 percent sepia, 10 percent ink"
      >
        <div className="bg-paper" style={{ flexBasis: "60%" }} />
        <div className="flex" style={{ flexBasis: "30%" }}>
          <div className="flex-1 bg-sepia-wash" />
          <div className="flex-1 bg-sepia-line" />
          <div className="flex-1 bg-sepia-muted" />
          <div className="flex-[1.4] bg-sepia" />
        </div>
        <div className="bg-ink" style={{ flexBasis: "8%" }} />
        <div className="bg-blush" style={{ flexBasis: "2%" }} />
      </div>
      <ul className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3 text-sm">
        {SHARES.map((s) => (
          <li key={s.key} className="flex items-start gap-2.5">
            <span
              className={`mt-1 size-3 shrink-0 rounded-full border border-sepia-line ${s.bg}`}
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-ink">
                {s.share}% {s.label}
              </strong>
              <span className="block text-sepia-muted">{s.note}</span>
            </span>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-3 text-sm">
        {SWATCHES.map((s) => (
          <li key={s.name} className="flex items-center gap-2.5">
            <span
              className={`size-7 shrink-0 rounded-lg border border-sepia-line ${s.cls}`}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink">{s.name}</span>
              <span className="block text-xs text-sepia-muted">{s.hex}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
