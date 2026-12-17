import { Archive, Armchair, Books, Feather, type Icon } from "@phosphor-icons/react";

export interface Section {
  to: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short: string;
  icon: Icon;
}

export const SECTIONS: readonly Section[] = [
  { to: "/library", label: "Library", short: "Library", icon: Books },
  { to: "/poems", label: "Poems", short: "Poems", icon: Feather },
  { to: "/ideas", label: "Creative Box", short: "Ideas", icon: Archive },
  { to: "/reading-room", label: "Reading Room", short: "Reading", icon: Armchair },
];
