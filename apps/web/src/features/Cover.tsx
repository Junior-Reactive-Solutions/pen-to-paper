import type { CoverStyle } from "../lib/types";

const CLOTHS = ["ink", "sepia", "vandyke", "wash"] as const;
const ORNAMENTS = ["frame", "rule", "nib", "none"] as const;

const CLOTH_CLASS: Record<(typeof CLOTHS)[number], string> = {
  ink: "bg-ink text-paper",
  sepia: "bg-sepia text-paper",
  vandyke: "bg-vandyke text-paper",
  wash: "bg-sepia-wash text-ink border border-sepia-line",
};

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** A book never looks unfinished: with no chosen cover, one is made from the title. */
export function resolveCover(title: string, style: CoverStyle | null | undefined) {
  if (style?.kind === "image" && style.url) return { kind: "image" as const, url: style.url };
  const h = hash(title || "untitled");
  return {
    kind: "cloth" as const,
    cloth: style?.cloth ?? CLOTHS[h % CLOTHS.length]!,
    ornament: style?.ornament ?? ORNAMENTS[Math.floor(h / 7) % ORNAMENTS.length]!,
  };
}

export function Cover({
  title,
  subtitle,
  style,
  className = "",
}: {
  title: string;
  subtitle?: string | null;
  style?: CoverStyle | null;
  className?: string;
}) {
  const cover = resolveCover(title, style);
  if (cover.kind === "image") {
    return (
      <img
        src={cover.url}
        alt={`Cover of ${title || "Untitled"}`}
        className={`aspect-[2/3] w-full rounded-[4px] object-cover shadow-card ${className}`}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={`Cover of ${title || "Untitled"}`}
      data-cloth={cover.cloth}
      data-ornament={cover.ornament}
      className={`relative flex aspect-[2/3] w-full flex-col items-center justify-center overflow-hidden rounded-[4px] px-[12%] text-center shadow-card ${CLOTH_CLASS[cover.cloth]} ${className}`}
    >
      {/* The spine hinge, a quiet shadow down the left edge. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-[6%] w-px bg-current opacity-20"
      />
      {cover.ornament === "frame" && (
        <span aria-hidden="true" className="absolute inset-[7%] border border-current opacity-40" />
      )}
      {cover.ornament === "nib" && (
        <span
          aria-hidden="true"
          className="mb-3 block h-6 w-3 rounded-b-full border border-current opacity-60"
        />
      )}
      <span className="font-heading text-[clamp(0.8rem,3.4cqw,1.5rem)] font-semibold italic leading-tight [text-wrap:balance]">
        {title || "Untitled"}
      </span>
      {cover.ornament === "rule" && (
        <span aria-hidden="true" className="mt-3 block h-px w-1/3 bg-current opacity-50" />
      )}
      {subtitle && <span className="mt-2 text-[0.6rem] opacity-70">{subtitle}</span>}
    </div>
  );
}

export const COVER_CLOTHS = CLOTHS;
export const COVER_ORNAMENTS = ORNAMENTS;
