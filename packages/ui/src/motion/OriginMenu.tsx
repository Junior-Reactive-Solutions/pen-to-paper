import * as Menu from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import { useReducedMotion } from "./prefs";

export interface OriginMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
}

interface OriginMenuProps {
  /** Accessible name of the trigger, for example "New". */
  triggerLabel: string;
  /** Visible trigger content. */
  trigger: ReactNode;
  items: readonly OriginMenuItem[];
}

/** A menu that grows out of the exact point of its trigger. Import motion.css once. */
export function OriginMenu({ triggerLabel, trigger, items }: OriginMenuProps) {
  const reduced = useReducedMotion();
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          type="button"
          aria-label={triggerLabel}
          className="inline-flex items-center gap-1.5 rounded-control border border-sepia-line bg-page px-3 py-2 text-small font-medium text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {trigger}
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          sideOffset={6}
          align="start"
          data-reduced={reduced}
          className="ptp-origin-menu z-50 min-w-44 rounded-card border border-sepia-line bg-page p-1.5 shadow-window"
        >
          {items.map((item) => (
            <Menu.Item
              key={item.id}
              onSelect={item.onSelect}
              className="cursor-default rounded-control px-3 py-2 text-small text-sepia outline-none data-[highlighted]:bg-sepia-wash data-[highlighted]:text-ink"
            >
              {item.label}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
