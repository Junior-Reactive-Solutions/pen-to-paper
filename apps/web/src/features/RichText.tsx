import type { ReactNode } from "react";

interface Mark {
  type: string;
  attrs?: { href?: string };
}
export interface RichNode {
  type?: string;
  text?: string;
  attrs?: { level?: number; href?: string };
  marks?: Mark[];
  content?: RichNode[];
}

const SAFE_LINK = /^(https?:|mailto:)/i;

function withMarks(text: ReactNode, marks: Mark[] = []): ReactNode {
  return marks.reduce<ReactNode>((inner, m) => {
    switch (m.type) {
      case "bold":
        return <strong>{inner}</strong>;
      case "italic":
        return <em>{inner}</em>;
      case "underline":
        return <u>{inner}</u>;
      case "strike":
        return <s>{inner}</s>;
      case "code":
        return <code>{inner}</code>;
      case "link":
        return m.attrs?.href && SAFE_LINK.test(m.attrs.href) ? (
          <a href={m.attrs.href} rel="noopener noreferrer nofollow" target="_blank">
            {inner}
          </a>
        ) : (
          inner
        );
      default:
        return inner;
    }
  }, text);
}

function render(node: RichNode, key: number): ReactNode {
  const kids = (node.content ?? []).map(render);
  switch (node.type) {
    case "text":
      return <span key={key}>{withMarks(node.text ?? "", node.marks)}</span>;
    case "paragraph":
      return <p key={key}>{kids}</p>;
    case "heading": {
      const level = Math.min(Math.max(node.attrs?.level ?? 2, 2), 4);
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      return <Tag key={key}>{kids}</Tag>;
    }
    case "blockquote":
      return <blockquote key={key}>{kids}</blockquote>;
    case "bulletList":
      return <ul key={key}>{kids}</ul>;
    case "orderedList":
      return <ol key={key}>{kids}</ol>;
    case "listItem":
      return <li key={key}>{kids}</li>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    default:
      return kids.length ? <div key={key}>{kids}</div> : null;
  }
}

/**
 * Draws chapter content (Tiptap JSON) as plain React elements. Only known shapes are drawn and links
 * are limited to web and mail addresses, so nothing in a manuscript can run a script.
 */
export function RichText({ doc, fallback }: { doc: unknown; fallback: string }) {
  const root = doc as RichNode | null;
  if (!root || typeof root !== "object" || !Array.isArray(root.content) || !root.content.length) {
    return (
      <>
        {fallback
          .split(/\n+/)
          .filter(Boolean)
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
      </>
    );
  }
  return <>{root.content.map(render)}</>;
}
