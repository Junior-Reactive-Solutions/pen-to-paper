import type { ReactNode } from "react";
import { motion } from "motion/react";
import { riseIn } from "../lib/motion";

interface CardProps {
  title: string;
  icon: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, icon, aside, children, className = "" }: CardProps) {
  return (
    <motion.section
      variants={riseIn}
      className={`rounded-card border border-sepia-line bg-page p-5 shadow-card ${className}`}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-heading text-lg font-semibold text-ink">
          <span className="text-sepia" aria-hidden="true">
            {icon}
          </span>
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </motion.section>
  );
}
