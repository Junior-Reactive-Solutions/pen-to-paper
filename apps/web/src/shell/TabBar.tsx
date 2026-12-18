import { DotsThree } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { CrossfadeIcon, useReducedMotion } from "@ptp/ui/motion";
import { LayoutGroup, motion } from "motion/react";
import { NavLink } from "react-router";
import { SECTIONS } from "./nav";

// A full-height, full-width target per tab (Fitts): the thumb never has to aim at the icon.
const ITEM =
  "relative grid min-h-14 w-full place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink [-webkit-tap-highlight-color:transparent]";

/** The soft pill that glides behind the current tab. */
function Pill() {
  const reduced = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      layoutId="tabbar-pill"
      className="absolute inset-x-1.5 inset-y-2 rounded-full bg-sepia-wash"
      transition={reduced ? { duration: 0.01 } : { type: "spring", stiffness: 420, damping: 28 }}
    />
  );
}

export function TabBar({ onMore }: { onMore: () => void }) {
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sepia-line bg-page pb-[env(safe-area-inset-bottom)]"
    >
      <LayoutGroup id="tabbar">
        <ul className="grid grid-cols-5">
          {SECTIONS.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                aria-label={label}
                title={label}
                className={({ isActive }) =>
                  `${ITEM} ${isActive ? "text-ink" : "text-sepia-muted active:text-ink"}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <Pill />}
                    <CrossfadeIcon iconKey={isActive ? "on" : "off"}>
                      {/* The current tab's icon sits in a dark tile, as on the phone dock it was drawn from. */}
                      <span
                        className={`relative grid size-8 place-items-center rounded-[0.6rem] ${
                          isActive ? "bg-ink text-paper" : ""
                        }`}
                      >
                        <Icon icon={icon} size="lg" weight={isActive ? "fill" : "regular"} />
                      </span>
                    </CrossfadeIcon>
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={onMore}
              aria-label="More"
              title="More"
              className={`${ITEM} text-sepia-muted active:text-ink`}
            >
              <span className="relative grid size-8 place-items-center">
                <Icon icon={DotsThree} size="lg" weight="bold" />
              </span>
            </button>
          </li>
        </ul>
      </LayoutGroup>
    </nav>
  );
}
