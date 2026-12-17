import { WarningCircle } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useState } from "react";
import { uploadCover } from "../upload";
import { BTN, FIELD } from "../ui";
import {
  FONTS,
  ORNAMENTS,
  PRESETS,
  readability,
  TEMPLATES,
  type Aesthetic,
  type FontId,
  type OrnamentId,
  type PresetId,
  type TemplateId,
} from "./aesthetic";
import { rgbToCss } from "./contrast";

/** Averages a picture into one colour so the readability check can judge it. Falls back to unknown. */
export async function measureAverage(url: string): Promise<string | undefined> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    const ctx = c.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, 8, 8);
    const d = ctx.getImageData(0, 0, 8, 8).data;
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]!;
      g += d[i + 1]!;
      b += d[i + 2]!;
    }
    const n = d.length / 4;
    return `#${[r, g, b]
      .map((v) =>
        Math.round(v / n)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  } catch {
    return undefined;
  }
}

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-1 text-small font-medium text-ink">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Choice({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`${BTN} aria-pressed:bg-sepia-wash aria-pressed:font-semibold`}
    >
      {children}
    </button>
  );
}

export function AestheticsPanel({
  value,
  onChange,
}: {
  value: Aesthetic;
  onChange: (next: Aesthetic) => void;
}) {
  const [upload, setUpload] = useState("");
  const report = readability(value);
  const set = (patch: Partial<Aesthetic>) => onChange({ ...value, ...patch });

  return (
    <div>
      <Group title="Background">
        {(Object.keys(PRESETS) as PresetId[]).map((p) => (
          <Choice
            key={p}
            on={value.background.kind === "preset" && value.background.preset === p}
            onClick={() => set({ background: { ...value.background, kind: "preset", preset: p } })}
          >
            {PRESETS[p].label}
          </Choice>
        ))}
      </Group>
      <label className="mb-4 block text-small text-ink">
        Background picture
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="mt-1 block w-full text-small"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setUpload("");
            try {
              const url = await uploadCover(file);
              const average = await measureAverage(url);
              set({ background: { ...value.background, kind: "image", url, average } });
            } catch (err) {
              setUpload(err instanceof Error ? err.message : "Upload failed.");
            }
          }}
        />
      </label>
      {upload && (
        <p role="alert" className="-mt-2 mb-3 text-caption text-sepia">
          {upload}
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <label className="text-small text-ink">
          Overlay
          <select
            value={value.overlay.color}
            onChange={(e) =>
              set({
                overlay: { ...value.overlay, color: e.target.value === "paper" ? "paper" : "ink" },
              })
            }
            className={`${FIELD} mt-1`}
          >
            <option value="ink">Dark wash</option>
            <option value="paper">Pale wash</option>
          </select>
        </label>
        <label className="text-small text-ink">
          Overlay strength
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={Math.round(value.overlay.opacity * 100)}
            aria-label="Overlay strength"
            onChange={(e) =>
              set({ overlay: { ...value.overlay, opacity: Number(e.target.value) / 100 } })
            }
            className="mt-2 w-full"
          />
        </label>
        {value.background.kind === "image" && (
          <>
            <label className="text-small text-ink">
              Blur
              <input
                type="range"
                min={0}
                max={12}
                aria-label="Blur"
                value={value.background.blur}
                onChange={(e) =>
                  set({ background: { ...value.background, blur: Number(e.target.value) } })
                }
                className="mt-2 w-full"
              />
            </label>
            <label className="text-small text-ink">
              Focus left to right
              <input
                type="range"
                min={0}
                max={100}
                aria-label="Focus left to right"
                value={value.background.focal.x}
                onChange={(e) =>
                  set({
                    background: {
                      ...value.background,
                      focal: { ...value.background.focal, x: Number(e.target.value) },
                    },
                  })
                }
                className="mt-2 w-full"
              />
            </label>
            <label className="text-small text-ink">
              Focus top to bottom
              <input
                type="range"
                min={0}
                max={100}
                aria-label="Focus top to bottom"
                value={value.background.focal.y}
                onChange={(e) =>
                  set({
                    background: {
                      ...value.background,
                      focal: { ...value.background.focal, y: Number(e.target.value) },
                    },
                  })
                }
                className="mt-2 w-full"
              />
            </label>
          </>
        )}
      </div>

      <div
        role="status"
        data-readable={report.ok ? "yes" : "no"}
        className="mb-4 flex items-start gap-2 rounded-control border border-sepia-line bg-page p-3 text-small text-ink"
      >
        {!report.ok && <Icon icon={WarningCircle} className="mt-0.5 shrink-0" />}
        <span>
          {report.ok ? (
            <>Easy to read (contrast {report.ratio.toFixed(1)} to 1).</>
          ) : (
            <>
              Hard to read here (contrast {report.ratio.toFixed(1)} to 1; 4.5 is the aim).
              {report.fix && (
                <>
                  {" "}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() =>
                      set({ overlay: { color: report.fix!.overlay, opacity: report.fix!.opacity } })
                    }
                  >
                    Add a {report.fix.overlay === "ink" ? "dark" : "pale"} wash of{" "}
                    {Math.round(report.fix.opacity * 100)}%
                  </button>
                </>
              )}
            </>
          )}
        </span>
      </div>

      <Group title="Layout">
        {(Object.keys(TEMPLATES) as TemplateId[]).map((t) => (
          <Choice key={t} on={value.template === t} onClick={() => set({ template: t })}>
            {TEMPLATES[t]}
          </Choice>
        ))}
      </Group>
      <Group title="Ornament">
        {ORNAMENTS.map((o: OrnamentId) => (
          <Choice key={o} on={value.ornament === o} onClick={() => set({ ornament: o })}>
            {label(o)}
          </Choice>
        ))}
      </Group>
      <Group title="Poem font">
        {(Object.keys(FONTS) as FontId[]).map((f) => (
          <Choice key={f} on={value.font === f} onClick={() => set({ font: f })}>
            {FONTS[f].label}
          </Choice>
        ))}
      </Group>
      <Group title="Alignment">
        {(["left", "center", "right"] as const).map((al) => (
          <Choice key={al} on={value.align === al} onClick={() => set({ align: al })}>
            {label(al)}
          </Choice>
        ))}
        <Choice on={value.dropCap} onClick={() => set({ dropCap: !value.dropCap })}>
          Drop cap
        </Choice>
      </Group>
      <span className="sr-only" style={{ color: rgbToCss(report.text) }}>
        Chosen text colour
      </span>
    </div>
  );
}
