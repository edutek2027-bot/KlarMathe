import { leseEingabe } from "../mathe/eingabe";

// Stacked fraction as children learn it at school: numerator over denominator.
// Also handles mixed numbers ("1 1/2") and plain numbers ("0,5", "3").

const NENNER_WOERTER: Record<number, string> = {
  2: "Halbe", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebtel",
  8: "Achtel", 9: "Neuntel", 10: "Zehntel", 11: "Elftel", 12: "Zwölftel",
};

/** Spoken form for screen readers, e.g. "3 Viertel". */
export function bruchVorlesen(z: number, n: number): string {
  if (n === 1) return String(z);
  if (z === 1 && n === 2) return "ein Halb";
  return `${z} ${NENNER_WOERTER[n] ?? `${n}tel`}`;
}

export function BruchAnzeige({ text, gross = false }: { text: string; gross?: boolean }) {
  const t = text.trim();
  const gemischt = t.match(/^(-?)(\d+) (\d+)\/(\d+)$/);
  const bruch = t.match(/^(-?)(\d+)\/(\d+)$/);
  const klasse = gross ? "bruch bruch-gross" : "bruch";

  if (bruch) {
    const [, vz, z, n] = bruch;
    return (
      <span className="bruch-gruppe" aria-label={`${vz ? "minus " : ""}${bruchVorlesen(Number(z), Number(n))}`} role="img">
        {vz && <span aria-hidden="true">−</span>}
        <span className={klasse} aria-hidden="true">
          <span className="bruch-z">{z}</span>
          <span className="bruch-n">{n}</span>
        </span>
      </span>
    );
  }
  if (gemischt) {
    const [, vz, g, z, n] = gemischt;
    return (
      <span className="bruch-gruppe" role="img" aria-label={`${vz ? "minus " : ""}${g} und ${bruchVorlesen(Number(z), Number(n))}`}>
        <span aria-hidden="true">{vz && "−"}{g}</span>
        <span className={klasse} aria-hidden="true">
          <span className="bruch-z">{z}</span>
          <span className="bruch-n">{n}</span>
        </span>
      </span>
    );
  }
  // formula fractions with letters, e.g. [[g · h/2]] or [[(a + c) · h/2]]: stacked, read as "… durch …"
  const formel = t.match(/^([^/]*[A-Za-zÄÖÜäöüß(][^/]*)\/([^/]+)$/) ?? t.match(/^([^/]+)\/([^/]*[A-Za-zÄÖÜäöüß(][^/]*)$/);
  if (formel) {
    const [, z, n] = formel;
    return (
      <span className="bruch-gruppe" role="img" aria-label={`${z.trim()} durch ${n.trim()}`}>
        <span className={klasse} aria-hidden="true">
          <span className="bruch-z">{z.trim()}</span>
          <span className="bruch-n">{n.trim()}</span>
        </span>
      </span>
    );
  }
  // plain numbers: show with Austrian decimal comma
  const e = leseEingabe(t);
  const anzeige = (e.ok && e.form === "dezimal" ? t.replace(".", ",") : t).replace(/^-/, "−");
  return <span className={gross ? "zahl-gross" : undefined}>{anzeige}</span>;
}
