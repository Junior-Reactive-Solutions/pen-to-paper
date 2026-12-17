import {
  ArrowClockwise,
  ArrowCounterClockwise,
  DotsThree,
  Highlighter,
  LinkSimple,
  ListBullets,
  ListNumbers,
  Quotes,
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
  TextB,
  TextHOne,
  TextHTwo,
  TextItalic,
  TextStrikethrough,
  TextUnderline,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Typography from "@tiptap/extension-typography";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";

export interface EditorChange {
  json: { type: string; [k: string]: unknown };
  text: string;
}

interface Props {
  /** The document to open. Changing `key` on the component opens a different one. */
  content: unknown;
  onChange: (change: EditorChange) => void;
  onReady?: (editor: Editor) => void;
  placeholder?: string;
  /** Wait this long after the last keystroke before reporting. The brief asks for at most 500 ms. */
  debounceMs?: number;
}

function Tool({
  label,
  icon,
  active,
  onClick,
  disabled,
}: {
  label: string;
  icon: PhosphorIcon;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      // Keep the selection in the page when a toolbar button is pressed.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid size-9 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:opacity-40 ${
        active ? "bg-sepia-wash text-ink" : ""
      }`}
    >
      <Icon icon={icon} />
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-sepia-line" />;

function LinkTool({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const active = editor.isActive("link");

  function apply() {
    const href = url.trim();
    if (!href) return;
    const safe = /^(https?:|mailto:)/i.test(href) ? href : `https://${href}`;
    editor.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
    setOpen(false);
    setUrl("");
  }

  return (
    <>
      <Tool
        label="Link"
        icon={LinkSimple}
        active={active}
        onClick={() => {
          if (active) {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
          } else {
            setUrl("");
            setOpen((o) => !o);
          }
        }}
      />
      {open && (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <input
            autoFocus
            aria-label="Link address"
            placeholder="Paste a link"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-44 rounded-control border border-sepia-line bg-page px-2 py-1.5 text-small text-ink focus-visible:outline-2 focus-visible:outline-ink"
          />
          <button
            type="submit"
            className="rounded-control bg-ink px-2.5 py-1.5 text-small font-medium text-paper"
          >
            Add
          </button>
        </form>
      )}
    </>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  // Re-render when the selection or marks change so pressed states stay true.
  useEditorState({
    editor,
    selector: (s) => ({
      doc: s.editor.state.doc,
      selection: s.editor.state.selection,
      marks: s.editor.state.storedMarks,
    }),
    // Compare by identity: ProseMirror makes a new doc, selection or mark list whenever one changes.
    equalityFn: (a, b) =>
      !!b && a.doc === b.doc && a.selection === b.selection && a.marks === b.marks,
  });
  const run = () => editor.chain().focus();
  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-sepia-line bg-page/95 px-2 py-1.5 backdrop-blur"
    >
      <Tool
        label="Undo"
        icon={ArrowCounterClockwise}
        disabled={!editor.can().undo()}
        onClick={() => run().undo().run()}
      />
      <Tool
        label="Redo"
        icon={ArrowClockwise}
        disabled={!editor.can().redo()}
        onClick={() => run().redo().run()}
      />
      <Divider />
      <Tool
        label="Heading 1"
        icon={TextHOne}
        active={editor.isActive("heading", { level: 1 })}
        onClick={() => run().toggleHeading({ level: 1 }).run()}
      />
      <Tool
        label="Heading 2"
        icon={TextHTwo}
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => run().toggleHeading({ level: 2 }).run()}
      />
      <Divider />
      <Tool
        label="Bold"
        icon={TextB}
        active={editor.isActive("bold")}
        onClick={() => run().toggleBold().run()}
      />
      <Tool
        label="Italic"
        icon={TextItalic}
        active={editor.isActive("italic")}
        onClick={() => run().toggleItalic().run()}
      />
      <Tool
        label="Underline"
        icon={TextUnderline}
        active={editor.isActive("underline")}
        onClick={() => run().toggleUnderline().run()}
      />
      <Tool
        label="Strikethrough"
        icon={TextStrikethrough}
        active={editor.isActive("strike")}
        onClick={() => run().toggleStrike().run()}
      />
      <Tool
        label="Highlight"
        icon={Highlighter}
        active={editor.isActive("highlight")}
        onClick={() => run().toggleHighlight().run()}
      />
      <LinkTool editor={editor} />
      <Divider />
      <Tool
        label="Quote"
        icon={Quotes}
        active={editor.isActive("blockquote")}
        onClick={() => run().toggleBlockquote().run()}
      />
      <Tool
        label="Bulleted list"
        icon={ListBullets}
        active={editor.isActive("bulletList")}
        onClick={() => run().toggleBulletList().run()}
      />
      <Tool
        label="Numbered list"
        icon={ListNumbers}
        active={editor.isActive("orderedList")}
        onClick={() => run().toggleOrderedList().run()}
      />
      <Divider />
      <Tool
        label="Align left"
        icon={TextAlignLeft}
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => run().setTextAlign("left").run()}
      />
      <Tool
        label="Align centre"
        icon={TextAlignCenter}
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => run().setTextAlign("center").run()}
      />
      <Tool
        label="Align right"
        icon={TextAlignRight}
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => run().setTextAlign("right").run()}
      />
      <Divider />
      <Tool label="Scene break" icon={DotsThree} onClick={() => run().setHorizontalRule().run()} />
    </div>
  );
}

/** The chapter page: a formatting toolbar, a white sheet set in Literata, and word counts. */
export function ManuscriptEditor({
  content,
  onChange,
  onReady,
  placeholder = "Begin here…",
  debounceMs = 500,
}: Props) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight,
      Typography,
      Placeholder.configure({ placeholder }),
    ],
    content: (content as object | null) ?? undefined,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Chapter text",
        class: "ptp-prose",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: ed }) => {
      pending.current = true;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flush(ed), debounceMs);
    },
  });

  useEffect(() => {
    if (editor) onReady?.(editor);
    // report once per editor instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  function flush(ed: Editor) {
    if (!pending.current) return;
    pending.current = false;
    clearTimeout(timer.current);
    onChangeRef.current({
      json: ed.getJSON() as EditorChange["json"],
      text: ed.getText({ blockSeparator: "\n\n" }),
    });
  }

  // Never leave words behind: send them the moment the tab is hidden or the page unmounts.
  useEffect(() => {
    if (!editor) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") flush(editor);
    };
    const onPageHide = () => flush(editor);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      flush(editor);
    };
  }, [editor]);

  const counts = useEditorState({
    editor,
    selector: (s) => {
      // Tiptap can run this while the editor is being torn down or before its schema exists.
      const doc = s.editor && !s.editor.isDestroyed ? s.editor.state?.doc : undefined;
      const text = doc ? doc.textBetween(0, doc.content.size, " ") : "";
      return { words: text.split(/\s+/).filter(Boolean).length, characters: text.length };
    },
  });

  if (!editor) return null;

  return (
    <div className="overflow-hidden rounded-card border border-sepia-line bg-page shadow-card">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
      <div className="flex gap-4 border-t border-sepia-line px-5 py-2 text-caption text-sepia-muted">
        <span>{counts.words} words</span>
        <span>{counts.characters} characters</span>
      </div>
    </div>
  );
}
