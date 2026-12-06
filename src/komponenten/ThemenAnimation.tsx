import { useEffect, useState } from "react";

// Start page showcase: one small animated example for each topic of the app
// (fractions, decimals, calculating, units, variables). The scenes change by
// themselves; a pause button and one button per scene give full control
// (WCAG 2.2.2). With "reduce motion" nothing moves until a button is used.

const SZENE_MS = 3600;

function bewegungReduziert(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// --- the five scenes --------------------------------------------------------

const KREIS_TEILE = [
  "M60 60 L60 10 A50 50 0 0 1 110 60 Z",
  "M60 60 L110 60 A50 50 0 0 1 60 110 Z",
  "M60 60 L60 110 A50 50 0 0 1 10 60 Z",
  "M60 60 L10 60 A50 50 0 0 1 60 10 Z",
];

function Brueche() {
  return (
    <div className="szene-inhalt">
      <svg viewBox="0 0 120 120" className="szene-bild szene-kreis">
        {KREIS_TEILE.map((d, i) => (
          <path key={i} d={d} className={`szene-teil${i < 3 ? " szene-teil-fuellen" : ""}`} style={{ animationDelay: `${0.25 + i * 0.45}s` }} />
        ))}
      </svg>
      <span className="szene-bruch szene-erscheinen" style={{ animationDelay: "1.6s" }}>
        <span>3</span><span className="szene-bruchlinie" /><span>4</span>
      </span>
    </div>
  );
}

function Dezimalzahlen() {
  // 100 squares, 75 coloured row by row
  return (
    <div className="szene-inhalt">
      <svg viewBox="0 0 102 102" className="szene-bild szene-raster">
        {Array.from({ length: 100 }, (_, i) => {
          const zeile = Math.floor(i / 10);
          return (
            <rect key={i} x={1 + (i % 10) * 10} y={1 + zeile * 10} width={10} height={10}
              className={`szene-kaestchen${i < 75 ? " szene-teil-fuellen" : ""}`}
              style={{ animationDelay: `${0.2 + zeile * 0.18 + (i % 10) * 0.012}s` }} />
          );
        })}
      </svg>
      <span className="szene-zahl szene-erscheinen" style={{ animationDelay: "1.7s" }}>0,75</span>
    </div>
  );
}

function Rechnen() {
  return (
    <div className="szene-inhalt">
      <div className="szene-rechnung" aria-hidden="true">
        <span className="szene-erscheinen" style={{ animationDelay: "0.2s" }}>3,50</span>
        <span className="szene-erscheinen" style={{ animationDelay: "0.6s" }}><b>+</b> 1,25</span>
        <span className="szene-strich szene-wachsen" style={{ animationDelay: "1s" }} />
        <span className="szene-erscheinen szene-ergebnis" style={{ animationDelay: "1.4s" }}>4,75</span>
      </div>
    </div>
  );
}

function Groessen() {
  return (
    <div className="szene-inhalt szene-spalte">
      <svg viewBox="0 0 210 44" className="szene-bild szene-lineal">
        <rect x="4" y="6" width="202" height="26" rx="4" className="szene-lineal-grund" />
        <rect x="4" y="6" width="202" height="26" rx="4" className="szene-lineal-fuellung szene-wachsen" style={{ animationDelay: "0.3s" }} />
        {Array.from({ length: 21 }, (_, i) => (
          <line key={i} x1={5 + i * 10} x2={5 + i * 10} y1={6} y2={i % 10 === 0 ? 32 : i % 5 === 0 ? 24 : 16} className="szene-strichmarke" />
        ))}
      </svg>
      <span className="szene-zahl szene-erscheinen" style={{ animationDelay: "1.4s" }}>1 m = 100 cm</span>
    </div>
  );
}

function Variablen() {
  return (
    <div className="szene-inhalt szene-spalte">
      <span className="szene-gleichung szene-erscheinen" style={{ animationDelay: "0.2s" }}>
        <span className="szene-x">x</span> + 7 = 15
      </span>
      <span className="szene-gleichung szene-erscheinen" style={{ animationDelay: "1.2s" }}>
        <span className="szene-x">x</span> = 8 <span className="szene-haken">✓</span>
      </span>
    </div>
  );
}

const SZENEN = [
  { titel: "Brüche", Bild: Brueche },
  { titel: "Dezimalzahlen", Bild: Dezimalzahlen },
  { titel: "Rechnen", Bild: Rechnen },
  { titel: "Größen", Bild: Groessen },
  { titel: "Variablen", Bild: Variablen },
];

export function ThemenAnimation() {
  const [nr, setNr] = useState(0);
  const [laeuft, setLaeuft] = useState(() => !bewegungReduziert());

  useEffect(() => {
    if (!laeuft) return;
    const id = window.setInterval(() => setNr((n) => (n + 1) % SZENEN.length), SZENE_MS);
    return () => window.clearInterval(id);
  }, [laeuft]);

  const { titel, Bild } = SZENEN[nr];
  return (
    <div className="themen-animation">
      <div className="szene" role="img" aria-label={`Beispiel aus dem Thema ${titel}`}>
        {/* key: every change starts the animation of the scene again */}
        <div key={nr} className="szene-wechsel" aria-hidden="true">
          <Bild />
          <span className="szene-titel">{titel}</span>
        </div>
      </div>
      <div className="szene-steuerung">
        {SZENEN.map((s, i) => (
          <button key={s.titel} type="button" className="szene-punkt" aria-label={`Beispiel ${s.titel} zeigen`}
            aria-pressed={i === nr} onClick={() => { setNr(i); setLaeuft(false); }}>
            <span className={i === nr ? "punkt punkt-aktiv" : "punkt"} />
          </button>
        ))}
        <button type="button" className="szene-pause" onClick={() => setLaeuft(!laeuft)}
          aria-label={laeuft ? "Animation anhalten" : "Animation abspielen"}>
          <span aria-hidden="true">{laeuft ? "❚❚" : "▶"}</span>
        </button>
      </div>
    </div>
  );
}
