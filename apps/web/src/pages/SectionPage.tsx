import { motion } from "motion/react";

interface SectionPageProps {
  title: string;
  blurb: string;
}

/** Placeholder for a studio section until its phase builds it. */
export function SectionPage({ title, blurb }: SectionPageProps) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-body leading-relaxed text-sepia">{blurb}</p>
      <p className="mt-2 text-small text-sepia-muted">Coming in a later phase.</p>
    </motion.section>
  );
}
