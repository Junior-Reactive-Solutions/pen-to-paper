import { ChartLineUp, Trash } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { NavLink } from "react-router";
import { NibMark } from "../components/NibMark";
import { SECTIONS } from "./nav";

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-sepia-line bg-sepia-wash/70 px-4 py-6">
      <NavLink
        to="/studio"
        className="mb-8 flex items-center gap-2.5 rounded-control px-2 py-1 text-ink"
      >
        <NibMark className="size-8 shrink-0" />
        <span className="font-heading text-heading font-semibold italic">Pen to Paper</span>
      </NavLink>
      <nav aria-label="Studio">
        <ul className="space-y-1">
          {SECTIONS.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-control px-3 py-2 text-small font-medium ${
                    isActive ? "bg-page text-ink shadow-card" : "text-sepia hover:bg-page/60"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon icon={icon} weight={isActive ? "fill" : "regular"} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <NavLink
        to="/studio/progress"
        className={({ isActive }) =>
          `mt-auto flex items-center gap-3 rounded-control px-3 py-2 text-small font-medium ${isActive ? "bg-page text-ink shadow-card" : "text-sepia hover:bg-page/60"}`
        }
      >
        <Icon icon={ChartLineUp} />
        Build progress
      </NavLink>
      <NavLink
        to="/trash"
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-control px-3 py-2 text-small font-medium ${isActive ? "bg-page text-ink shadow-card" : "text-sepia hover:bg-page/60"}`
        }
      >
        <Icon icon={Trash} />
        Trash
      </NavLink>
    </aside>
  );
}
