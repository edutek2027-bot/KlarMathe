import type { Bild as BildDaten } from "../inhalt/schema";
import { Bruchmodell } from "./Bruchmodell";
import { Zahlenstrahl } from "./Zahlenstrahl";

/** Shows one picture from the content files. */
export function Bild({ bild, groesse }: { bild: BildDaten; groesse?: "normal" | "klein" }) {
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
