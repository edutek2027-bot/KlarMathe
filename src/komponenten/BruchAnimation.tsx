import { useEffect, useState } from "react";

const TEILE = 4;
const SCHRITT_MS = 1100;
// Quarter slices of a circle (center 60/60, radius 50), clockwise from the top.
const KREIS_TEILE = [
  "M60 60 L60 10 A50 50 0 0 1 110 60 Z",
  "M60 60 L110 60 A50 50 0 0 1 60 110 Z",
  "M60 60 L60 110 A50 50 0 0 1 10 60 Z",
  "M60 60 L10 60 A50 50 0 0 1 60 10 Z",
];

function bewegungReduziert(): boolean {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Calm intro animation: a fraction strip and a circle fill up quarter by
 * quarter (1/4, 2/4, 3/4, 4/4) while the fraction counts along.
 * With "reduce motion" the picture stays still at 3/4.
 */
export function BruchAnimation() {
  const [gefuellt, setGefuellt] = useState(bewegungReduziert() ? 3 : 1);

  useEffect(() => {
    if (bewegungReduziert()) return;
    const id = window.setInterval(() => {
      // 1 -> 2 -> 3 -> 4 -> (short pause) 0 -> 1 ...
      setGefuellt((n) => (n >= TEILE ? 0 : n + 1));
    }, SCHRITT_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bruch-animation" role="img"
      aria-label="Ein Kreis und ein Bruchstreifen werden Viertel für Viertel gefärbt.">
      <svg viewBox="0 0 120 120" className="bruch-kreis" aria-hidden="true">
        {KREIS_TEILE.map((d, i) => (
          <path key={i} d={d} className={i < gefuellt ? "teil teil-voll" : "teil"} />
        ))}
      </svg>

      <div className="bruch-rechts" aria-hidden="true">
        <div className="bruch-anzeige">
          <span key={gefuellt} className="bruch-zaehler">{gefuellt}</span>
          <span className="bruch-linie" />
          <span className="bruch-nenner">{TEILE}</span>
        </div>
        <svg viewBox="0 0 204 34" className="bruch-streifen">
          {Array.from({ length: TEILE }, (_, i) => (
            <rect key={i} x={2 + i * 50} y={2} width={50} height={30} rx={3}
              className={i < gefuellt ? "teil teil-voll" : "teil"} />
          ))}
        </svg>
      </div>
    </div>
  );
}
