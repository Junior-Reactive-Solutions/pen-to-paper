import { motion, LayoutGroup } from "motion/react";
import { useId, useRef, type KeyboardEvent } from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Icon } from "../Icon";
import { cute } from "./springs";
import { useReducedMotion } from "./prefs";

/** The ink pill that glides behind the active item. Shared by PillTabs and the phone tab bar. */
export function GlidePill({ layoutId }: { layoutId: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      className="absolute inset-0 rounded-full bg-ink"
      transition={reduced ? { duration: 0.01 } : cute}
    />
  );
}

export interface PillTab {
  id: string;
  label: string;
  icon?: PhosphorIcon;
}

interface PillTabsProps {
  tabs: readonly PillTab[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
}

/** Tabs with a gliding pill. Arrow keys, Home and End move between them. */
export function PillTabs({ tabs, value, onChange, ariaLabel }: PillTabsProps) {
  const group = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === value);
    let next: number;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    const target = tabs[next]!;
    onChange(target.id);
    refs.current[target.id]?.focus();
  }

  return (
    <LayoutGroup id={group}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
        className="inline-flex gap-1 rounded-full bg-sepia-wash p-1"
      >
        {tabs.map((t) => {
          const active = t.id === value;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(t.id)}
              className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-small font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                active ? "text-paper" : "text-sepia"
              }`}
            >
              {active && <GlidePill layoutId="pill" />}
              <span className="relative flex items-center gap-1.5">
                {t.icon && <Icon icon={t.icon} size="sm" weight={active ? "fill" : "regular"} />}
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
