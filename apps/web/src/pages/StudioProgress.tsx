import { motion } from "motion/react";
import { HealthCard } from "../components/HealthCard";
import { NibMark } from "../components/NibMark";
import { PaletteCard } from "../components/PaletteCard";
import { PortsCard } from "../components/PortsCard";
import { RoadmapCard } from "../components/RoadmapCard";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export function StudioProgress() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.header
        variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
        className="mb-8 flex items-start gap-4"
      >
        <NibMark className="size-14 shrink-0 text-ink sm:size-16" title="Pen to Paper nib" />
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
            Pen to Paper
          </h1>
          <p className="mt-2 max-w-xl text-body leading-relaxed text-sepia">
            Your writing studio and little library is being built. This page shows how far along it
            is, and checks that everything is talking to everything else.
          </p>
        </div>
      </motion.header>
      {/* How far the build has come leads; the technical checks follow it. */}
      <RoadmapCard />
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <HealthCard />
        <PortsCard />
        <PaletteCard />
      </div>
    </motion.div>
  );
}
