import { useEffect, useState } from "react";

// Number / fraction input. Children type numerator and denominator into two
// big boxes stacked like in the exercise book. Decimal numbers or whole numbers
// go into a single field. The result is passed on as text, e.g. "3/4", "1 1/2", "0,75".

type Modus = "bruch" | "gemischt" | "zahl";

interface Props {
  format: "beliebig" | "bruch" | "gekuerzt" | "dezimal" | "gemischt";
  einheit?: string;
  /** the answer is a whole number: start with the single field, not with the fraction boxes */
  ganzzahlig?: boolean;
  gesperrt: boolean;
  onAenderung: (text: string) => void;
  onAbschicken: () => void;
}

function startModus(format: Props["format"], ganzzahlig: boolean): Modus {
  if (format === "dezimal") return "zahl";
  if (format === "beliebig" && ganzzahlig) return "zahl";
  if (format === "gemischt") return "gemischt";
  return "bruch";
}

export function ZahlEingabe({ format, einheit, ganzzahlig = false, gesperrt, onAenderung, onAbschicken }: Props) {
  const [modus, setModus] = useState<Modus>(startModus(format, ganzzahlig));
  const [ganze, setGanze] = useState("");
  const [zaehler, setZaehler] = useState("");
  const [nenner, setNenner] = useState("");
  const [zahl, setZahl] = useState("");

  useEffect(() => {
    let text = "";
    if (modus === "zahl") text = zahl;
    else {
      const bruch = zaehler || nenner ? `${zaehler}/${nenner}` : "";
      text = modus === "gemischt" && ganze ? `${ganze}${bruch ? " " + bruch : ""}` : bruch;
      // only a numerator, no denominator: treat as whole number
      if (zaehler && !nenner && !(modus === "gemischt" && ganze)) text = zaehler;
    }
    onAenderung(text.trim());
  }, [modus, ganze, zaehler, nenner, zahl, onAenderung]);

  const nurZiffern = (v: string) => v.replace(/[^\d]/g, "").slice(0, 6);
  const enter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onAbschicken();
    }
  };
  const feld = (wert: string, setzen: (v: string) => void, label: string, extra = "") => (
    <input
      className={`eingabe-feld ${extra}`}
      value={wert}
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      disabled={gesperrt}
      onChange={(e) => setzen(nurZiffern(e.target.value))}
      onKeyDown={enter}
    />
  );

  return (
    <div className="zahl-eingabe">
      <div className="zahl-eingabe-zeile">
        {modus === "zahl" ? (
          <input
            className="eingabe-feld eingabe-breit"
            value={zahl}
            inputMode={ganzzahlig ? "numeric" : "decimal"}
            autoComplete="off"
            aria-label="Deine Antwort"
            placeholder={ganzzahlig ? "z. B. 12" : "z. B. 0,75"}
            disabled={gesperrt}
            onChange={(e) => setZahl(e.target.value.replace(/[^\d,.\-\s/]/g, "").slice(0, 12))}
            onKeyDown={enter}
          />
        ) : (
          <>
            {modus === "gemischt" && feld(ganze, setGanze, "Ganze", "eingabe-ganze")}
            <span className="eingabe-bruch">
              {feld(zaehler, setZaehler, "Zähler")}
              <span className="eingabe-bruchstrich" aria-hidden="true" />
              {feld(nenner, setNenner, "Nenner")}
            </span>
          </>
        )}
        {einheit && <span className="eingabe-einheit">{einheit}</span>}
      </div>
      {format === "beliebig" && !ganzzahlig && !gesperrt && (
        <button type="button" className="link-knopf" onClick={() => setModus(modus === "zahl" ? "bruch" : "zahl")}>
          {modus === "zahl" ? "Lieber als Bruch eingeben" : "Lieber als Dezimalzahl oder ganze Zahl eingeben"}
        </button>
      )}
    </div>
  );
}
