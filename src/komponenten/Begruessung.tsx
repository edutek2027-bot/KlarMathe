import { useEffect, useState } from "react";

// Short welcome animation when the app is opened on the start page:
// the logo grows in, the lens fills with colour, the name appears letter by
// letter and a few maths symbols float in the background. Shown once per
// browser session, never with "reduce motion"; a tap or a key skips it.
// The page underneath is already there, so screen readers are not affected.

const SCHLUESSEL = "klarmathe.begruessung";
const DAUER_MS = 2300;
const AUSBLENDEN_MS = 500;
// symbols with their place (left %, top %), around the edges so they never cover the name
const SYMBOLE: [string, number, number][] = [
  ["½", 8, 8], ["0,75", 70, 6], ["x", 86, 24], ["+", 10, 28], ["cm", 6, 70],
  ["¾", 84, 68], ["=", 22, 88], ["kg", 66, 88], ["·", 44, 4], ["3,5", 42, 92],
];

function sollZeigen(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const h = window.location.hash;
  if (h !== "" && h !== "#/" && h !== "#") return false;
  try {
    if (sessionStorage.getItem(SCHLUESSEL)) return false;
    sessionStorage.setItem(SCHLUESSEL, "1");
  } catch {
    // no storage (private mode): just show it
  }
  return true;
}

export function Begruessung() {
  const [phase, setPhase] = useState<"an" | "aus" | "weg">(() => (sollZeigen() ? "an" : "weg"));

  useEffect(() => {
    if (phase === "weg") return;
    const t = window.setTimeout(() => setPhase(phase === "an" ? "aus" : "weg"), phase === "an" ? DAUER_MS : AUSBLENDEN_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "an") return;
    const weiter = () => setPhase("aus");
    window.addEventListener("keydown", weiter);
    return () => window.removeEventListener("keydown", weiter);
  }, [phase]);

  if (phase === "weg") return null;
  return (
    <div className={`begruessung${phase === "aus" ? " begruessung-aus" : ""}`} aria-hidden="true" onClick={() => setPhase("aus")}>
      {SYMBOLE.map(([s, links, oben], i) => (
        <span key={i} className="begruessung-symbol"
          style={{ left: `${links}%`, top: `${oben}%`, animationDelay: `${(i % 5) * 0.15}s` }}>
          {s}
        </span>
      ))}
      <div className="begruessung-mitte">
        <svg viewBox="0 0 48 48" className="begruessung-logo">
          <rect width="48" height="48" rx="12" fill="#fdf1e6" />
          <circle cx="21" cy="21" r="12" fill="#fff" stroke="#2f6f5e" strokeWidth="4" />
          <line x1="30" y1="30" x2="40" y2="40" stroke="#2f6f5e" strokeWidth="5" strokeLinecap="round" className="begruessung-griff" />
          <path d="M21 12.5 A8.5 8.5 0 0 0 21 29.5 Z" fill="#f08a3c" className="begruessung-linse" />
          <line x1="21" y1="11" x2="21" y2="31" stroke="#2f6f5e" strokeWidth="2" />
        </svg>
        <div className="begruessung-name">
          {"KlarMathe".split("").map((b, i) => (
            <span key={i} style={{ animationDelay: `${0.55 + i * 0.06}s` }}>{b}</span>
          ))}
        </div>
        <div className="begruessung-zeile">Mathe – Schritt für Schritt</div>
      </div>
    </div>
  );
}
