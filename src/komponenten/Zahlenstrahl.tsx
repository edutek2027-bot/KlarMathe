import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { leseEingabe } from "../mathe/eingabe";
import { BruchAnzeige } from "./BruchAnzeige";
import { Text } from "./Text";

// Number line (Zahlenstrahl) with equal scale steps. Static: shows points.
// Interactive: tap/click to set a point; it snaps to the nearest scale mark.
// Keyboard: focus the line, then ← / → move the point by one step.

interface Punkt {
  wert: string;
  beschriftung?: string;
}

interface Props {
  von: string;
  bis: string;
  einteilung: number;
  punkte?: Punkt[];
  /** interactive: chosen scale mark (0 … einteilung) or null */
  auswahl?: number | null;
  onAuswahl?: (teilstrich: number) => void;
}

const BREITE = 600;

function wert(text: string): number {
  const e = leseEingabe(text);
  return e.ok ? e.wert.alsZahl() : 0;
}

/** position (as number) of a scale mark */
export function teilstrichWert(von: string, bis: string, einteilung: number, i: number): number {
  return wert(von) + ((wert(bis) - wert(von)) * i) / einteilung;
}

export function Zahlenstrahl({ von, bis, einteilung, punkte = [], auswahl = null, onAuswahl }: Props) {
  const interaktiv = !!onAuswahl;
  const flaeche = useRef<HTMLDivElement>(null);
  // long labels (e.g. 100 000) need more room at the ends so that they are not cut off
  const RAND = Math.max(30, Math.ceil(Math.max(von.length, bis.length) * 10.5));
  const [a, b] = [wert(von), wert(bis)];
  const prozent = (x: number) => ((RAND + ((x - a) / (b - a)) * (BREITE - 2 * RAND)) / BREITE) * 100;
  const teilstrichProzent = (i: number) => ((RAND + (i / einteilung) * (BREITE - 2 * RAND)) / BREITE) * 100;

  function setzeAusZeiger(e: PointerEvent) {
    if (!onAuswahl || !flaeche.current) return;
    const r = flaeche.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * BREITE;
    const i = Math.round(((x - RAND) / (BREITE - 2 * RAND)) * einteilung);
    onAuswahl(Math.max(0, Math.min(einteilung, i)));
  }

  function taste(e: KeyboardEvent) {
    if (!onAuswahl) return;
    const aktuell = auswahl ?? -1;
    let neu: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") neu = Math.min(einteilung, aktuell + 1);
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") neu = Math.max(0, aktuell < 0 ? 0 : aktuell - 1);
    if (e.key === "Home") neu = 0;
    if (e.key === "End") neu = einteilung;
    if (neu !== null) {
      e.preventDefault();
      onAuswahl(neu);
    }
  }

  const sliderProps = interaktiv
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": `Zahlenstrahl von ${von} bis ${bis}, ${einteilung} gleiche Abschnitte. Mit den Pfeiltasten den Punkt verschieben.`,
        "aria-valuemin": 0,
        "aria-valuemax": einteilung,
        "aria-valuenow": auswahl ?? undefined,
        "aria-valuetext": auswahl === null ? "noch kein Punkt gesetzt" : `Teilstrich ${auswahl} von ${einteilung}`,
        onKeyDown: taste,
        onPointerDown: setzeAusZeiger,
      }
    : { role: "img", "aria-label": `Zahlenstrahl von ${von} bis ${bis} mit ${einteilung} gleichen Abschnitten` };

  return (
    <div className={`zahlenstrahl${interaktiv ? " zahlenstrahl-aktiv" : ""}${punkte.length ? " zahlenstrahl-mit-punkten" : ""}`} ref={flaeche} {...sliderProps}>
      <svg viewBox={`0 0 ${BREITE} 70`} aria-hidden="true">
        <line x1={RAND - 12} y1={35} x2={BREITE - RAND + 18} y2={35} className="zs-linie" />
        <path d={`M${BREITE - RAND + 18} 35 l-10 -6 v12 Z`} className="zs-pfeil" />
        {Array.from({ length: einteilung + 1 }, (_, i) => {
          const x = RAND + (i / einteilung) * (BREITE - 2 * RAND);
          const lang = i === 0 || i === einteilung;
          return <line key={i} x1={x} x2={x} y1={lang ? 20 : 26} y2={lang ? 50 : 44} className="zs-strich" />;
        })}
        {auswahl !== null && (
          <circle cx={RAND + (auswahl / einteilung) * (BREITE - 2 * RAND)} cy={35} r={11} className="zs-auswahl" />
        )}
      </svg>
      {/* labels as HTML so that fractions look like in the exercise book */}
      <div className="zs-beschriftung" aria-hidden="true">
        <span style={{ left: `${teilstrichProzent(0)}%` }}><BruchAnzeige text={von} /></span>
        <span style={{ left: `${teilstrichProzent(einteilung)}%` }}><BruchAnzeige text={bis} /></span>
      </div>
      {punkte.length > 0 && (
        <div className="zs-punkte" aria-hidden="true">
          {punkte.map((p, i) => (
            <span key={i} className="zs-punkt" style={{ left: `${prozent(wert(p.wert))}%` }}>
              {p.beschriftung ? <Text>{p.beschriftung}</Text> : <BruchAnzeige text={p.wert} />}
              <span className="zs-punkt-marke" />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
