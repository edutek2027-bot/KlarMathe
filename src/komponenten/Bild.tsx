import type { Bild as BildDaten } from "../inhalt/schema";
import { Boxplot, boxplotBeschreibung } from "./Boxplot";
import { Bruchmodell, modellBeschreibung } from "./Bruchmodell";
import { Diagramm, diagrammBeschreibung } from "./Diagramm";
import { Geometrie } from "./Geometrie";
import { Rechnung, rechnungBeschreibung } from "./Rechnung";
import { Wertetabelle, tabelleBeschreibung } from "./Wertetabelle";
import { Zahlenstrahl } from "./Zahlenstrahl";

/** Shows one picture from the content files. */
export function Bild({ bild, groesse }: { bild: BildDaten; groesse?: "normal" | "klein" }) {
  if (bild.art === "rechnung") return <Rechnung {...bild} />;
  if (bild.art === "tabelle") return <Wertetabelle {...bild} />;
  if (bild.art === "geometrie") return <Geometrie {...bild} />;
  if (bild.art === "diagramm") return <Diagramm {...bild} />;
  if (bild.art === "boxplot") return <Boxplot {...bild} />;
  if (bild.art === "zahlenstrahl") {
    return <Zahlenstrahl von={bild.von} bis={bild.bis} einteilung={Number(bild.einteilung)} punkte={bild.punkte} />;
  }
  return <Bruchmodell art={bild.art} teile={Number(bild.teile)} gefaerbt={Number(bild.gefaerbt)} beschriftung={bild.beschriftung} groesse={groesse} />;
}

export function Bilder({ bilder }: { bilder?: BildDaten[] }) {
  if (!bilder?.length) return null;
  return (
    <div className="bilder">
      {bilder.map((b, i) => (
        <Bild key={i} bild={b} />
      ))}
    </div>
  );
}

/** short description of a picture for screen readers (e.g. for answer options that are only a picture) */
export function bildBeschreibung(bild: BildDaten): string {
  if (bild.art === "rechnung") return rechnungBeschreibung(bild);
  if (bild.art === "tabelle") return tabelleBeschreibung(bild);
  if (bild.art === "geometrie") return bild.beschreibung;
  if (bild.art === "diagramm") return diagrammBeschreibung(bild);
  if (bild.art === "boxplot") return boxplotBeschreibung(bild);
  if (bild.art === "zahlenstrahl") {
    const punkte = bild.punkte.map((p) => p.beschriftung ?? p.wert).join(", ");
    return `Zahlenstrahl von ${bild.von} bis ${bild.bis} mit ${bild.einteilung} gleichen Abschnitten${punkte ? `, Punkte: ${punkte}` : ""}`;
  }
  return modellBeschreibung(bild.art, Number(bild.teile), Number(bild.gefaerbt));
}
