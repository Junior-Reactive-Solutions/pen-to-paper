import type { OrnamentId } from "./aesthetic";

/** Small hand-drawn flourishes in a single line weight. They take the text colour, never their own. */
export function Ornament({ id, className = "" }: { id: OrnamentId; className?: string }) {
  if (id === "none") return null;
  const common = {
    "aria-hidden": true,
    viewBox: "0 0 120 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: `mx-auto block h-6 w-32 opacity-60 ${className}`,
  };
  switch (id) {
    case "vine":
      return (
        <svg {...common}>
          <path d="M6 12c14-12 22 12 36 0s22 12 36 0 22 12 36 0" />
          <path d="M30 8c2-5 7-5 8-1M66 8c2-5 7-5 8-1M102 8c2-5 7-5 8-1" />
        </svg>
      );
    case "crescent":
      return (
        <svg {...common}>
          <path d="M66 4a9 9 0 1 0 0 16 7 7 0 0 1 0-16z" />
          <path d="M20 12h28M72 12h28M104 12h.5M16 12h.5" />
        </svg>
      );
    case "arch":
      return (
        <svg {...common}>
          <path d="M48 22V12a12 12 0 0 1 24 0v10M54 22V13a6 6 0 0 1 12 0v9" />
          <path d="M20 22h80" />
        </svg>
      );
    case "quill":
      return (
        <svg {...common}>
          <path d="M84 4C70 6 56 14 46 22c8-1 14-3 20-8M46 22l-6 0M84 4c-2 8-8 12-18 10" />
          <path d="M18 20h24" />
        </svg>
      );
  }
}
