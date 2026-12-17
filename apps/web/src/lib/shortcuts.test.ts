import { describe, expect, it } from "vitest";
import {
  assertSafe,
  formatCombo,
  isEditableTarget,
  isProtected,
  matches,
  parseCombo,
  resolveShortcut,
  type Shortcut,
} from "./shortcuts";

const key = (k: string, init: KeyboardEventInit = {}, target?: HTMLElement) => {
  const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
  if (target) Object.defineProperty(e, "target", { value: target });
  return e;
};

describe("parseCombo", () => {
  it("reads modifiers and the final key", () => {
    expect(parseCombo("mod+shift+K")).toEqual({ mod: true, shift: true, alt: false, key: "k" });
    expect(parseCombo("?")).toEqual({ mod: false, shift: false, alt: false, key: "?" });
  });
});

describe("protected essentials", () => {
  it.each(["c", "x", "v", "a", "z", "y", "f", "p"])("mod+%s is protected", (k) => {
    expect(isProtected(`mod+${k}`)).toBe(true);
    expect(isProtected(`mod+shift+${k}`)).toBe(true);
  });

  it("allows the app's own shortcuts", () => {
    for (const k of ["mod+k", "mod+s", "mod+.", "mod+/", "mod+enter", "alt+n", "?"]) {
      expect(isProtected(k)).toBe(false);
    }
  });

  it("refuses to register a shortcut that takes over copy or paste", () => {
    expect(() =>
      assertSafe([{ id: "bad", keys: "mod+c", label: "x", group: "General", run: () => {} }]),
    ).toThrow(/essential/);
    expect(() =>
      assertSafe([{ id: "bad2", keys: "mod+v", label: "x", group: "General", run: () => {} }]),
    ).toThrow(/essential/);
  });

  it("requires a modifier for shortcuts that work while typing", () => {
    expect(() =>
      assertSafe([
        {
          id: "typing",
          keys: "?",
          label: "x",
          group: "General",
          allowInEditable: true,
          run: () => {},
        },
      ]),
    ).toThrow(/mod/);
  });

  it("never resolves copy, cut, paste, select all, undo or redo, even if registered", () => {
    const sneaky: Shortcut[] = ["c", "x", "v", "a", "z", "y"].map((k) => ({
      id: k,
      keys: `mod+${k}`,
      label: k,
      group: "General",
      allowInEditable: true,
      run: () => {},
    }));
    for (const k of ["c", "x", "v", "a", "z", "y"]) {
      expect(resolveShortcut(key(k, { ctrlKey: true }), sneaky, false)).toBeNull();
      expect(resolveShortcut(key(k, { metaKey: true }), sneaky, true)).toBeNull();
    }
    expect(resolveShortcut(key("Insert", { ctrlKey: true }), sneaky, false)).toBeNull();
    expect(resolveShortcut(key("Insert", { shiftKey: true }), sneaky, false)).toBeNull();
    expect(resolveShortcut(key("Delete", { shiftKey: true }), sneaky, false)).toBeNull();
  });
});

describe("matching", () => {
  it("uses Ctrl on Windows and Command on a Mac", () => {
    expect(matches(key("k", { ctrlKey: true }), "mod+k", false)).toBe(true);
    expect(matches(key("k", { metaKey: true }), "mod+k", false)).toBe(false);
    expect(matches(key("k", { metaKey: true }), "mod+k", true)).toBe(true);
    expect(matches(key("k", { ctrlKey: true }), "mod+k", true)).toBe(false);
  });

  it("does not match when extra modifiers are held", () => {
    expect(matches(key("k", { ctrlKey: true, shiftKey: true }), "mod+k", false)).toBe(false);
    expect(matches(key("k", { ctrlKey: true, altKey: true }), "mod+k", false)).toBe(false);
  });

  it("matches ? whether or not Shift is reported", () => {
    expect(matches(key("?", { shiftKey: true }), "?", false)).toBe(true);
    expect(matches(key("?"), "?", false)).toBe(true);
  });
});

describe("typing guard", () => {
  const run = () => {};
  const plain: Shortcut = { id: "help", keys: "?", label: "h", group: "General", run };
  const modded: Shortcut = {
    id: "theme",
    keys: "mod+.",
    label: "t",
    group: "General",
    allowInEditable: true,
    run,
  };

  it("detects inputs, textareas and contenteditable", () => {
    const input = document.createElement("input");
    const area = document.createElement("textarea");
    const div = document.createElement("div");
    div.setAttribute("contenteditable", "true");
    const child = document.createElement("span");
    div.append(child);
    document.body.append(input, area, div);
    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(area)).toBe(true);
    expect(isEditableTarget(child)).toBe(true);
    expect(isEditableTarget(document.body)).toBe(false);
  });

  it("does not steal plain keys while typing, but allows opted-in modifier shortcuts", () => {
    const input = document.createElement("input");
    document.body.append(input);
    expect(resolveShortcut(key("?", { shiftKey: true }, input), [plain], false)).toBeNull();
    expect(resolveShortcut(key(".", { ctrlKey: true }, input), [modded], false)).toBe(modded);
  });

  it("ignores shortcuts without a handler (coming soon)", () => {
    const soon: Shortcut = { id: "save", keys: "mod+s", label: "s", group: "Writing" };
    expect(resolveShortcut(key("s", { ctrlKey: true }), [soon], false)).toBeNull();
  });
});

describe("formatCombo", () => {
  it("writes Ctrl combos for Windows and symbols for a Mac", () => {
    expect(formatCombo("mod+shift+k", false)).toEqual(["Ctrl", "Shift", "K"]);
    expect(formatCombo("mod+shift+k", true)).toEqual(["⌘", "⇧", "K"]);
    expect(formatCombo("mod+enter", false)).toEqual(["Ctrl", "Enter"]);
  });
});
