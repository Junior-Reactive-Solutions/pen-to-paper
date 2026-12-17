import { act, fireEvent, render, screen } from "@testing-library/react";
import type { Editor } from "@tiptap/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ManuscriptEditor } from "./ManuscriptEditor";

let editor: Editor | null = null;
beforeEach(() => {
  editor = null;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
afterEach(() => vi.useRealTimers());

function mount(props: Partial<Parameters<typeof ManuscriptEditor>[0]> = {}) {
  const onChange = vi.fn();
  const utils = render(
    <ManuscriptEditor
      content={null}
      onChange={onChange}
      onReady={(e) => (editor = e)}
      debounceMs={500}
      {...props}
    />,
  );
  return { onChange, ...utils };
}

describe("ManuscriptEditor", () => {
  it("offers the full formatting toolbar", () => {
    mount();
    const bar = screen.getByRole("toolbar", { name: "Formatting" });
    for (const name of [
      "Bold",
      "Italic",
      "Underline",
      "Strikethrough",
      "Highlight",
      "Link",
      "Quote",
      "Bulleted list",
      "Numbered list",
      "Align left",
      "Align centre",
      "Align right",
      "Scene break",
      "Heading 1",
      "Heading 2",
      "Undo",
      "Redo",
    ]) {
      expect(bar.querySelector(`[aria-label="${name}"]`), name).not.toBeNull();
    }
  });

  it("tells assistive tech what the writing area is", () => {
    mount();
    expect(screen.getByRole("textbox", { name: "Chapter text" })).toBeInTheDocument();
  });

  it("reports changes after a pause, not on every keystroke", async () => {
    const { onChange } = mount();
    act(() => void editor!.commands.insertContent("Hello"));
    act(() => void editor!.commands.insertContent(" world"));
    expect(onChange).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(600));
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0]![0];
    expect(arg.text).toBe("Hello world");
    expect(arg.json.type).toBe("doc");
  });

  it("sends pending words straight away when the page is left", () => {
    const { onChange, unmount } = mount();
    act(() => void editor!.commands.insertContent("Do not lose me"));
    expect(onChange).not.toHaveBeenCalled();
    unmount();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0].text).toBe("Do not lose me");
  });

  it("sends pending words when the tab is hidden", () => {
    const { onChange } = mount();
    act(() => void editor!.commands.insertContent("Hidden soon"));
    act(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("formats with the toolbar and shows the pressed state", () => {
    mount();
    act(() => void editor!.commands.insertContent("plain"));
    act(() => void editor!.commands.selectAll());
    fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(editor!.isActive("bold")).toBe(true);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  });

  it("inserts a scene break", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Scene break" }));
    expect(editor!.getJSON().content?.some((n) => n.type === "horizontalRule")).toBe(true);
  });

  it("counts words and characters", () => {
    mount();
    act(() => void editor!.commands.insertContent("one two three"));
    expect(screen.getByText("3 words")).toBeInTheDocument();
    expect(screen.getByText("13 characters")).toBeInTheDocument();
  });

  it("counts the words of a chapter that is already written when it opens", () => {
    mount({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Once upon a time" }] }],
      },
    });
    expect(screen.getByText("4 words")).toBeInTheDocument();
  });

  it("opens an existing document", () => {
    mount({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Once" }] }],
      },
    });
    expect(editor!.getText()).toBe("Once");
  });
});
