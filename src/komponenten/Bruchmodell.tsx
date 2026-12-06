import type { KeyboardEvent } from "react";
import { bruchVorlesen } from "./BruchAnzeige";
import { Text } from "./Text";

// Fraction models: circle (Kreis), strip (Bruchstreifen), rectangle (Rechteck).
// Static: shows `gefaerbt` coloured parts. Interactive: every part can be
// clicked / tapped or toggled with the keyboard (Tab + Leertaste).

export type Modellart = "kreis" | "streifen" | "rechteck";

interface Props {
  art: Modellart;
  teile: number;
  /** static: number of coloured parts (from the start) */
  gefaerbt?: number;
  /** interactive: which parts are marked */
  markiert?: boolean[];
  onUmschalten?: (index: number) => void;
  beschriftung?: string;
  /** "klein" for answer options and inline use */
  groesse?: "normal" | "klein";
}

/** rows × columns for the rectangle model, as square as possible (8 -> 2 × 4) */
/** text for screen readers, e.g. "Kreis mit 4 gleich großen Teilen, 1 davon gefärbt (1 Viertel)" */
export function modellBeschreibung(art: Modellart, teile: number, gefaerbt: number): string {
  const name = art === "kreis" ? "Kreis" : art === "streifen" ? "Bruchstreifen" : "Rechteck";
  return `${name} mit ${teile} gleich großen Teilen, ${gefaerbt} davon gefärbt (${bruchVorlesen(gefaerbt, teile)})`;
}

export function raster(teile: number): [number, number] {
  let zeilen = Math.floor(Math.sqrt(teile));
  while (teile % zeilen !== 0) zeilen--;
  return [zeilen, teile / zeilen];
}

function kreisTeil(i: number, teile: number, r = 46, cx = 50, cy = 50): string {
  if (teile === 1) return `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  const winkel = (k: number) => (2 * Math.PI * k) / teile - Math.PI / 2;
  const [a1, a2] = [winkel(i), winkel(i + 1)];
  const gross = teile === 1 ? 1 : 0;
  const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(3)} ${(cy + r * Math.sin(a)).toFixed(3)}`;
  return `M${cx} ${cy} L${p(a1)} A${r} ${r} 0 ${gross} 1 ${p(a2)} Z`;
}

export function Bruchmodell({ art, teile, gefaerbt = 0, markiert, onUmschalten, beschriftung, groesse = "normal" }: Props) {
  const interaktiv = !!onUmschalten && !!markiert;
  const istGefaerbt = (i: number) => (markiert ? !!markiert[i] : i < gefaerbt);
  const anzahl = markiert ? markiert.filter(Boolean).length : gefaerbt;

  const teilProps = (i: number) => {
    const klasse = `modell-teil${istGefaerbt(i) ? " modell-teil-voll" : ""}${interaktiv ? " modell-teil-aktiv" : ""}`;
    if (!interaktiv) return { className: klasse };
    return {
      className: klasse,
      role: "checkbox",
      tabIndex: 0,
      "aria-checked": istGefaerbt(i),
      "aria-label": `Teil ${i + 1} von ${teile}`,
      onClick: () => onUmschalten!(i),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onUmschalten!(i);
        }
      },
    };
  };

  let inhalt;
  let viewBox;
  if (art === "kreis") {
    viewBox = "0 0 100 100";
    inhalt = Array.from({ length: teile }, (_, i) => <path key={i} d={kreisTeil(i, teile)} {...teilProps(i)} />);
  } else if (art === "streifen") {
    viewBox = "0 0 240 44";
    const b = 236 / teile;
    inhalt = Array.from({ length: teile }, (_, i) => (
      <rect key={i} x={2 + i * b} y={2} width={b} height={40} {...teilProps(i)} />
    ));
  } else {
    const [zeilen, spalten] = raster(teile);
    const w = 160, h = 120;
    viewBox = `0 0 ${w + 4} ${h + 4}`;
    inhalt = Array.from({ length: teile }, (_, i) => {
      const zeile = Math.floor(i / spalten), spalte = i % spalten;
      return (
        <rect key={i} x={2 + (spalte * w) / spalten} y={2 + (zeile * h) / zeilen} width={w / spalten} height={h / zeilen} {...teilProps(i)} />
      );
    });
  }

  const beschreibung = modellBeschreibung(art, teile, anzahl);

  return (
    <figure className={`modell modell-${art} modell-${groesse}`}>
      <svg
        viewBox={viewBox}
        role={interaktiv ? "group" : "img"}
        aria-label={interaktiv ? `${art === "kreis" ? "Kreis" : art === "streifen" ? "Bruchstreifen" : "Rechteck"} mit ${teile} Teilen zum Markieren` : beschreibung}
      >
        {inhalt}
      </svg>
      {beschriftung && <figcaption><Text>{beschriftung}</Text></figcaption>}
    </figure>
  );
}
