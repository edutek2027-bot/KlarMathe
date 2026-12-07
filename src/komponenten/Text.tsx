import { Fragment, type ReactNode } from "react";
import { BruchAnzeige } from "./BruchAnzeige";

// Renders content text with two small markers:
//   **fett**   -> bold
//   [[3/4]]    -> stacked fraction
// Line breaks ("\n") become separate lines.

function brueche(text: string, schluessel: string): ReactNode[] {
  return text.split(/(\[\[[^\]]+\]\])/g).map((t, i) => {
    const k = `${schluessel}-${i}`;
    if (t.startsWith("[[") && t.endsWith("]]")) return <BruchAnzeige key={k} text={t.slice(2, -2)} />;
    return <Fragment key={k}>{t}</Fragment>;
  });
}

// a number and its unit stay on one line: "80 €", "20 %", "5 cm²" (no-break space)
const EINHEIT = /(\d) (?=(?:%|‰|€|°C?|mm|cm|dm|m|km|g|dag|kg|t|ml|ℓ|Liter|min|h|s)(?:[²³])?(?![\p{L}\d]))/gu;
export function einheitenSchuetzen(text: string): string {
  return text.replace(EINHEIT, "$1\u00a0");
}

function zeile(roh: string, schluessel: string): ReactNode[] {
  const text = einheitenSchuetzen(roh);
  // bold parts may contain fractions: **[[1/2]] + [[1/4]]**
  const teile = text.split(/(\*\*[^*]+\*\*)/g);
  return teile.map((t, i) => {
    const k = `${schluessel}-${i}`;
    if (t.startsWith("**") && t.endsWith("**") && t.length > 4) return <strong key={k}>{brueche(t.slice(2, -2), k)}</strong>;
    return <Fragment key={k}>{brueche(t, k)}</Fragment>;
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
