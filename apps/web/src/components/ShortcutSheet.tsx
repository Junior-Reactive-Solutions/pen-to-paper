import { formatCombo, isMacPlatform, type Shortcut, type ShortcutGroup } from "../lib/shortcuts";
import { Sheet } from "../shell/Sheet";

const GROUPS: ShortcutGroup[] = ["General", "Navigate", "Writing"];

interface Props {
  open: boolean;
  onClose: () => void;
  shortcuts: readonly Shortcut[];
}

export function ShortcutSheet({ open, onClose, shortcuts }: Props) {
  const mac = isMacPlatform();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      description="Copy, cut, paste, select all, undo, redo and find always work the way you expect. Nothing here changes them."
    >
      {GROUPS.map((group) => {
        const items = shortcuts.filter((s) => s.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group} className="mb-5 last:mb-0">
            <h3 className="mb-2 text-caption font-semibold uppercase tracking-wide text-sepia-muted">
              {group}
            </h3>
            <ul className="divide-y divide-sepia-line/70">
              {items.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 py-2">
                  <span className="text-small text-sepia">
                    {s.label}
                    {!s.run && <span className="ml-2 text-caption text-sepia-muted">soon</span>}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    {formatCombo(s.keys, mac).map((k) => (
                      <kbd
                        key={k}
                        className="min-w-6 rounded-md border border-sepia-line bg-paper px-1.5 py-0.5 text-center font-sans text-caption font-medium text-ink"
                      >
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Sheet>
  );
}
