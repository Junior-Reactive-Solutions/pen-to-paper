import { DotsThree } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { GlidePill } from "@ptp/ui/motion";
import { LayoutGroup } from "motion/react";
import { NavLink } from "react-router";
import { SECTIONS } from "./nav";

const ITEM = "relative flex w-full flex-col items-center gap-0.5 py-2 text-caption font-medium";

export function TabBar({ onMore }: { onMore: () => void }) {
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sepia-line bg-page pb-[env(safe-area-inset-bottom)]"
    >
      <LayoutGroup id="tabbar">
        <ul className="grid grid-cols-5">
          {SECTIONS.map(({ to, label, short, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                aria-label={label}
                className={({ isActive }) =>
                  `${ITEM} ${isActive ? "text-paper" : "text-sepia-muted"}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <GlidePill layoutId="tabbar-pill" />}
                    <span className="relative flex flex-col items-center gap-0.5">
                      <Icon icon={icon} size="lg" weight={isActive ? "fill" : "regular"} />
                      {short}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button type="button" onClick={onMore} className={`${ITEM} text-sepia-muted`}>
              <Icon icon={DotsThree} size="lg" />
              More
            </button>
          </li>
        </ul>
      </LayoutGroup>
    </nav>
  );
}
