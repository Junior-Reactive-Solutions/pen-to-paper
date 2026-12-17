import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";

const SIZES = { sm: 16, md: 20, lg: 24 } as const;
export type IconSize = keyof typeof SIZES;

export interface IconProps {
  icon: PhosphorIcon;
  size?: IconSize;
  weight?: IconWeight;
  /** Give a label only when the icon carries meaning on its own. */
  label?: string;
  className?: string;
}

/** The one way to draw an icon in Pen to Paper: consistent sizes and accessible by default. */
export function Icon({
  icon: Glyph,
  size = "md",
  weight = "regular",
  label,
  className,
}: IconProps) {
  const px = SIZES[size];
  if (label) {
    return <Glyph size={px} weight={weight} className={className} role="img" aria-label={label} />;
  }
  return (
    <Glyph size={px} weight={weight} className={className} aria-hidden="true" focusable="false" />
  );
}
