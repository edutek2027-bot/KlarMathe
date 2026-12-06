import { Fragment, type ReactNode } from "react";
import { BruchAnzeige } from "./BruchAnzeige";

// Renders content text with two small markers:
//   **fett**   -> bold
//   [[3/4]]    -> stacked fraction
// Line breaks ("\n") become separate lines.

function zeile(text: string, schluessel: string): ReactNode[] {
  const teile = text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g);
  return teile.map((t, i) => {
    const k = `${schluessel}-${i}`;
    if (t.startsWith("**") && t.endsWith("**") && t.length > 4) return <strong key={k}>{t.slice(2, -2)}</strong>;
    if (t.startsWith("[[") && t.endsWith("]]")) return <BruchAnzeige key={k} text={t.slice(2, -2)} />;
    return <Fragment key={k}>{t}</Fragment>;
  });
}

export function Text({ children, als: Tag = "span" }: { children: string; als?: "span" | "p" | "div" }) {
  const zeilen = children.split("\n");
  return (
    <Tag className="text">
      {zeilen.map((z, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {zeile(z, String(i))}
        </Fragment>
      ))}
    </Tag>
  );
}
