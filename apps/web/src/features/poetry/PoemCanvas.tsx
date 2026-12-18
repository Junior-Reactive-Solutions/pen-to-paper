import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/caveat";
import type { CSSProperties } from "react";
import {
  backdrop,
  FONTS,
  normaliseAesthetic,
  readability,
  stanzas,
  type Aesthetic,
  type PresetId,
} from "./aesthetic";
import { INK, rgbToCss } from "./contrast";
import { Ornament } from "./Ornament";

/** Built-in backgrounds, painted from the studio's own paper and sepia tones. */
const PRESET_PAINT: Record<PresetId, CSSProperties> = {
  paper: {
    backgroundColor: "#fcf5ec",
    backgroundImage: "radial-gradient(rgb(94 63 27 / 0.07) 1px, transparent 1px)",
    backgroundSize: "7px 7px",
  },
  linen: {
    backgroundColor: "#f4e4d8",
    backgroundImage:
      "repeating-linear-gradient(0deg, rgb(94 63 27 / 0.06) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgb(94 63 27 / 0.06) 0 1px, transparent 1px 4px)",
  },
  watercolour: {
    backgroundColor: "#efd9d6",
    backgroundImage:
      "radial-gradient(60% 50% at 20% 25%, rgb(241 188 196 / 0.7), transparent), radial-gradient(55% 55% at 80% 70%, rgb(189 211 222 / 0.6), transparent), radial-gradient(40% 40% at 55% 10%, rgb(244 228 216 / 0.9), transparent)",
  },
  night: {
    backgroundColor: "#1c1916",
    backgroundImage:
      "radial-gradient(1.2px 1.2px at 18% 22%, #f3e9dc, transparent), radial-gradient(1px 1px at 72% 14%, #f3e9dc, transparent), radial-gradient(1.4px 1.4px at 44% 58%, #edd4ad, transparent), radial-gradient(1px 1px at 86% 70%, #f3e9dc, transparent), radial-gradient(1px 1px at 28% 84%, #edd4ad, transparent)",
  },
};

interface Props {
  title: string;
  text: string;
  aesthetic: unknown;
  /** Postcards show a few lines; the preview shows the whole poem. */
  excerpt?: boolean;
  className?: string;
}

/** A poem in its own look. Used by the gallery postcards, the editor preview and, later, the reader. */
export function PoemCanvas({ title, text, aesthetic, excerpt = false, className = "" }: Props) {
  const a: Aesthetic = normaliseAesthetic(aesthetic);
  const report = readability(a);
  const textColour = rgbToCss(report.text);
  const font = FONTS[a.font];
  const all = stanzas(text);
  // A card shows only the opening lines, so the title is never pushed out of a narrow frame.
  const shown = excerpt ? all.slice(0, 1).map((s) => s.slice(0, 4)) : all;
  const isImage = a.background.kind === "image" && a.background.url;
  const tint = a.overlay.color === "ink" ? "29 28 33" : "252 245 236";

  const body = (
    <div
      style={{
        color: textColour,
        textAlign: a.align,
        fontFamily: font.css,
        fontStyle: "italic" in font ? "italic" : "normal",
      }}
      className="min-w-0"
    >
      {title && (
        <h3
          className="mb-3 text-[1.15em] font-semibold leading-tight [text-wrap:balance]"
          style={{ fontFamily: "var(--font-display)", fontStyle: "normal" }}
        >
          {title}
        </h3>
      )}
      <Ornament id={a.ornament} className="mb-3" />
      {shown.length === 0 && <p className="opacity-60">A poem waits here.</p>}
      {shown.map((lines, i) => (
        <p
          key={i}
          className={`mb-[1.1em] leading-[1.7] ${i === 0 && a.dropCap ? "first-letter:float-left first-letter:mr-2 first-letter:text-[3em] first-letter:leading-[0.85]" : ""}`}
        >
          {lines.map((l, j) => (
            <span key={j} className="block min-h-[1.2em]">
              {l}
            </span>
          ))}
        </p>
      ))}
    </div>
  );

  const frame =
    a.template === "card" || a.template === "letter" ? (
      <div
        className="mx-auto w-[86%] rounded-[6px] px-[8%] py-[9%] shadow-card"
        style={{ background: rgbToCss(backdrop(a)) }}
      >
        {body}
        {a.template === "letter" && (
          <span
            aria-hidden="true"
            className="mx-auto mt-3 block size-6 rounded-full bg-blush-deep shadow-card"
          />
        )}
      </div>
    ) : a.template === "polaroid" ? (
      <div className="mx-auto w-[82%] rotate-[-1.2deg] rounded-[3px] bg-paper px-[6%] pb-[10%] pt-[6%] shadow-card">
        <div
          className="mb-3 aspect-square w-full rounded-[2px]"
          style={{ background: rgbToCss(backdrop(a)) }}
        />
        <div style={{ color: rgbToCss(INK) }}>
          <div style={{ fontFamily: font.css, textAlign: a.align }}>
            {title && (
              <p
                className="text-[1.05em] font-semibold"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {title}
              </p>
            )}
            {shown.slice(0, 1).map((l, i) => (
              <p key={i} className="leading-snug">
                {l.join(" / ")}
              </p>
            ))}
          </div>
        </div>
      </div>
    ) : a.template === "manuscript" ? (
      <div
        className="mx-auto w-[90%] rounded-[2px] px-[8%] py-[8%]"
        style={{
          background: `${rgbToCss(backdrop(a))} repeating-linear-gradient(transparent 0 1.6em, rgb(128 96 64 / 0.18) 1.6em calc(1.6em + 1px))`,
        }}
      >
        {body}
      </div>
    ) : (
      <div className="mx-auto w-[88%]">{body}</div>
    );

  return (
    <div
      data-template={a.template}
      data-contrast={report.ok ? "ok" : "low"}
      className={`@container relative isolate flex min-h-64 ring-1 ring-sepia-line items-center justify-center overflow-hidden rounded-card py-[8%] text-[clamp(0.8rem,3.4cqw,1.05rem)] ${className}`}
      style={isImage ? undefined : PRESET_PAINT[a.background.preset]}
    >
      {isImage && (
        <img
          src={a.background.url}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover"
          style={{
            objectPosition: `${a.background.focal.x}% ${a.background.focal.y}%`,
            filter: `blur(${a.background.blur}px)`,
            transform: a.background.blur ? "scale(1.08)" : undefined,
          }}
        />
      )}
      {(a.template === "bleed" || a.template === "card" || a.template === "letter") &&
        a.overlay.opacity > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ background: `rgb(${tint} / ${a.overlay.opacity})` }}
          />
        )}
      {frame}
    </div>
  );
}
