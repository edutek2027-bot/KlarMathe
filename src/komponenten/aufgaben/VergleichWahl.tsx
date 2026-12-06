import type { Vergleichszeichen } from "../../bewertung/pruefen";
import { BruchAnzeige } from "../BruchAnzeige";

const NAMEN: Record<Vergleichszeichen, string> = { "<": "ist kleiner als", "=": "ist gleich", ">": "ist größer als" };

export function VergleichWahl({ links, rechts, zeichen, gesperrt, onWahl }: {
  links: string;
  rechts: string;
  zeichen: Vergleichszeichen | null;
  gesperrt: boolean;
  onWahl: (z: Vergleichszeichen) => void;
}) {
  return (
    <div className="vergleich">
      <div className="vergleich-zeile">
        <BruchAnzeige text={links} gross />
        <span className={`vergleich-feld${zeichen ? " vergleich-feld-voll" : ""}`} aria-hidden="true">{zeichen ?? ""}</span>
        <BruchAnzeige text={rechts} gross />
      </div>
      <div className="zeichen-knoepfe" role="radiogroup" aria-label="Vergleichszeichen wählen">
        {(["<", "=", ">"] as const).map((z) => (
          <button
            key={z}
            type="button"
            role="radio"
            aria-checked={zeichen === z}
            aria-label={`${links} ${NAMEN[z]} ${rechts}`}
            className={`knopf knopf-wahl${zeichen === z ? " knopf-gewaehlt" : ""}`}
            disabled={gesperrt}
            onClick={() => onWahl(z)}
          >
            {z}
          </button>
        ))}
      </div>
    </div>
  );
}
