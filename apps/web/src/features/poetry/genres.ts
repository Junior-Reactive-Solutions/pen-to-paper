import {
  CloudRain,
  FlowerTulip,
  Ghost,
  HeartHalf,
  MaskHappy,
  MaskSad,
  Quotes,
  Skull,
  type Icon,
} from "@phosphor-icons/react";
import type { PoemGenre } from "@ptp/shared";

export interface GenreInfo {
  label: string;
  icon: Icon;
  /** The Dictionary of Color Combinations colour for the ribbon, from the brief. Chips and ribbons only. */
  ribbon: string;
  /** Text that reads on the ribbon. */
  onRibbon: string;
}

export const GENRES: Record<PoemGenre, GenreInfo> = {
  romance: { label: "Romance", icon: FlowerTulip, ribbon: "#F1BCC4", onRibbon: "#1d1c21" },
  terror: { label: "Terror", icon: Skull, ribbon: "#6E2419", onRibbon: "#fcf5ec" },
  wit: { label: "Wit", icon: Quotes, ribbon: "#CBC89C", onRibbon: "#1d1c21" },
  gothic: { label: "Gothic", icon: Ghost, ribbon: "#3C1837", onRibbon: "#fcf5ec" },
  sorrow: { label: "Sorrow", icon: CloudRain, ribbon: "#BDD3DE", onRibbon: "#1d1c21" },
  dramatic: { label: "Dramatic", icon: MaskSad, ribbon: "#A21727", onRibbon: "#fcf5ec" },
  humorous: { label: "Humorous", icon: MaskHappy, ribbon: "#FCC167", onRibbon: "#1d1c21" },
  emotional: { label: "Emotional", icon: HeartHalf, ribbon: "#C3B0BE", onRibbon: "#1d1c21" },
};
