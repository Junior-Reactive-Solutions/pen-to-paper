/**
 * Keyboard shortcut engine for Pen to Paper.
 *
 * Rules that never bend:
 *  - The essentials (copy, cut, paste, select all, undo, redo, find, print, tab and window keys) are
 *    PROTECTED. No shortcut may claim them, and the engine never calls preventDefault on them.
 *  - App shortcuts do not fire while the writer is typing in an input or the editor, unless the
 *    shortcut opts in with `allowInEditable` (and then it must carry the modifier key).
 *  - `mod` means Ctrl on Windows and Linux, Command on a Mac.
 */

export type ShortcutGroup = "General" | "Navigate" | "Writing";

export interface Shortcut {
  id: string;
  /** e.g. "mod+k", "mod+shift+l", "?" */
  keys: string;
  label: string;
  group: ShortcutGroup;
  /** Handler. Shortcuts without one are listed as "coming soon". */
  run?: () => void;
  /** Fire even while typing. Only for shortcuts that include `mod`. */
  allowInEditable?: boolean;
}

/** Keys that, together with the modifier, must keep their normal meaning in the browser and editor. */
export const PROTECTED_MOD_KEYS = new Set([
  "c", // copy
  "x", // cut
  "v", // paste
  "a", // select all
  "z", // undo / redo
  "y", // redo
  "f", // find
  "g", // find next
  "p", // print
  "r", // reload
  "w", // close tab
  "t", // new tab
  "n", // new window
  "l", // address bar
  "o", // open
]);

export interface ParsedCombo {
  mod: boolean;
  shift: boolean;
  alt: boolean;
  key: string;
}

export function parseCombo(keys: string): ParsedCombo {
  const parts = keys.toLowerCase().split("+");
  const key = parts.pop() ?? "";
  return {
    mod: parts.includes("mod"),
    shift: parts.includes("shift"),
    alt: parts.includes("alt"),
    key,
  };
}

export function isMacPlatform(
  nav: Pick<Navigator, "userAgent"> & { platform?: string } = navigator,
) {
  return /mac|iphone|ipad|ipod/i.test(nav.platform || nav.userAgent);
}

/** True when this combination would take over one of the essential shortcuts. */
export function isProtected(keys: string): boolean {
  const c = parseCombo(keys);
  return c.mod && !c.alt && PROTECTED_MOD_KEYS.has(c.key);
}

export function isProtectedEvent(e: KeyboardEvent, mac: boolean): boolean {
  const mod = mac ? e.metaKey : e.ctrlKey;
  const key = e.key.toLowerCase();
  if (mod && !e.altKey && PROTECTED_MOD_KEYS.has(key)) return true;
  // Older clipboard shortcuts: Ctrl+Insert, Shift+Insert, Shift+Delete.
  if ((e.ctrlKey && key === "insert") || (e.shiftKey && (key === "insert" || key === "delete"))) {
    return true;
  }
  return false;
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.closest('[contenteditable=""],[contenteditable="true"],[role="textbox"]')) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Does this keyboard event match the combination? */
export function matches(e: KeyboardEvent, keys: string, mac: boolean): boolean {
  const c = parseCombo(keys);
  const mod = mac ? e.metaKey : e.ctrlKey;
  const strayMod = mac ? e.ctrlKey : e.metaKey;
  if (mod !== c.mod || strayMod || e.altKey !== c.alt) return false;
  if (e.key.toLowerCase() !== c.key) return false;
  // Symbol keys such as "?" need Shift on many layouts, so Shift is not compared for them.
  const isSymbol = c.key.length === 1 && !/[a-z0-9]/.test(c.key);
  return isSymbol || e.shiftKey === c.shift;
}

/** Find the shortcut an event should trigger, or null. Pure: never touches the event. */
export function resolveShortcut(
  e: KeyboardEvent,
  shortcuts: readonly Shortcut[],
  mac: boolean,
): Shortcut | null {
  if (e.defaultPrevented || e.isComposing || e.repeat) return null;
  if (isProtectedEvent(e, mac)) return null;
  const typing = isEditableTarget(e.target);
  for (const s of shortcuts) {
    if (!s.run) continue;
    if (typing && !s.allowInEditable) continue;
    if (matches(e, s.keys, mac)) return s;
  }
  return null;
}

/** Throws when a definition would take over an essential shortcut or lacks a modifier in the editor. */
export function assertSafe(shortcuts: readonly Shortcut[]): void {
  for (const s of shortcuts) {
    if (isProtected(s.keys)) {
      throw new Error(`Shortcut "${s.id}" (${s.keys}) would override an essential shortcut.`);
    }
    if (s.allowInEditable && !parseCombo(s.keys).mod) {
      throw new Error(`Shortcut "${s.id}" must include mod to work while typing.`);
    }
  }
}

const KEY_NAMES: Record<string, string> = {
  enter: "Enter",
  escape: "Esc",
  "\\": "\\",
  "/": "/",
  ".": ".",
  "?": "?",
};

export function formatCombo(keys: string, mac: boolean): string[] {
  const c = parseCombo(keys);
  const out: string[] = [];
  if (c.mod) out.push(mac ? "⌘" : "Ctrl");
  if (c.alt) out.push(mac ? "⌥" : "Alt");
  if (c.shift) out.push(mac ? "⇧" : "Shift");
  out.push(KEY_NAMES[c.key] ?? c.key.toUpperCase());
  return out;
}
