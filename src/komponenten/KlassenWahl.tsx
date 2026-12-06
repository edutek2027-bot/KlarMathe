import { useState } from "react";
import type { Lernpaket } from "../inhalt/schema";
import { inhalte } from "../inhalt/laden";
import { ladeFortschritt } from "../lernen/fortschritt";
import { LERNSTAND_NAMEN } from "../lernen/anzeige";

// Start page: first choose the class (1–4), then the units of that class,
// grouped by Kompetenzbereich in the order of the Lehrplan. The choice is
// remembered on this device only.

const KLASSEN = [1, 2, 3, 4] as const;
const SCHLUESSEL = "klarmathe.v1.klasse";

function gespeicherteKlasse(): number {
  try {
    const k = Number(localStorage.getItem(SCHLUESSEL));
    if (KLASSEN.includes(k as (typeof KLASSEN)[number])) return k;
  } catch {
    // storage blocked: start with the first class
  }
  return 1;
}

/** units of one class, grouped by Kompetenzbereich (order of first appearance) */
export function nachBereich(pakete: Lernpaket[], klasse: number): [string, Lernpaket[]][] {
  const gruppen = new Map<string, Lernpaket[]>();
  for (const p of pakete) {
    if (p.lehrplanBezug.klasse !== klasse) continue;
    const b = p.lehrplanBezug.kompetenzbereich;
    gruppen.set(b, [...(gruppen.get(b) ?? []), p]);
  }
  return [...gruppen.entries()];
}

export function KlassenWahl() {
  const [klasse, setKlasse] = useState(gespeicherteKlasse);
  const waehle = (k: number) => {
    setKlasse(k);
    try {
      localStorage.setItem(SCHLUESSEL, String(k));
    } catch {
      // not saved – the choice still works for now
    }
  };
  const gruppen = nachBereich(inhalte.lernpakete, klasse);
  const anzahl = gruppen.reduce((n, [, l]) => n + l.length, 0);

  return (
    <section className="karte einblenden verzoegert-1" aria-labelledby="einheiten-titel">
      <h2 id="einheiten-titel">Deine Lerneinheiten</h2>
      <p className="klassen-frage" id="klassen-frage">In welche Klasse gehst du?</p>
      <div className="klassen-wahl" role="group" aria-labelledby="klassen-frage">
        {KLASSEN.map((k) => (
          <button key={k} type="button" className="klassen-knopf" aria-pressed={k === klasse} onClick={() => waehle(k)}>
            <span className="klassen-zahl">{k}.</span> Klasse
          </button>
        ))}
      </div>

      {anzahl === 0 ? (
        <p className="klassen-leer" role="status">
          Die Einheiten für die <strong>{klasse}. Klasse</strong> sind noch in Arbeit. Schau bald wieder vorbei!
          {klasse > 1 && <> Bis dahin kannst du den Stoff der 1. Klasse wiederholen.</>}
        </p>
      ) : (
        <>
          <p className="klassen-info" role="status">
            {anzahl} {anzahl === 1 ? "Einheit" : "Einheiten"} für die {klasse}. Klasse
          </p>
          {gruppen.map(([bereich, pakete]) => (
            <div className="bereich" key={bereich}>
              <h3 className="bereich-titel">{bereich}</h3>
              {pakete.map((lp) => {
                const f = ladeFortschritt(lp);
                return (
                  <div className="einheit" key={lp.id}>
                    <div>
                      <div className="einheit-titel">{lp.titel}</div>
                      {f && (
                        <div className="einheit-stand">
                          Lernstand: <span className={`lernstand lernstand-${f.lernstand}`}>{LERNSTAND_NAMEN[f.lernstand]}</span>
                        </div>
                      )}
                    </div>
                    <a className="knopf" href={`#/einheit/${encodeURIComponent(lp.id)}`}>
                      {f ? "Weitermachen" : "Starten"}
                    </a>
                  </div>
                );
              })}
            </div>
          ))}
        </>
      )}
    </section>
  );
}
