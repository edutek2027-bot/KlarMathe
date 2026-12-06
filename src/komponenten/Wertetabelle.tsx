// Table of values ("Wertetabelle") as used in Austrian schoolbooks: one row
// per quantity, the first cell is the name of the row. A gap is written "☐"
// and shown as an empty orange box. It is a real table, so screen readers
// can read it row by row.

import { Text } from "./Text";

interface Props {
  zeilen: { titel: string; werte: string[] }[];
  beschriftung?: string;
}

const LUECKE = "☐";

export function tabelleBeschreibung({ zeilen }: Props): string {
  return `Tabelle: ${zeilen.map((z) => `${z.titel}: ${z.werte.map((w) => (w === LUECKE ? "Lücke" : w)).join(", ")}`).join("; ")}`;
}

export function Wertetabelle({ zeilen, beschriftung }: Props) {
  return (
    <figure className="wertetabelle-rahmen">
      <div className="tabelle-rahmen">
        <table className="wertetabelle">
          <tbody>
            {zeilen.map((z, i) => (
              <tr key={i}>
                <th scope="row"><Text>{z.titel}</Text></th>
                {z.werte.map((w, j) =>
                  w === LUECKE ? (
                    <td key={j} className="wertetabelle-luecke"><span aria-hidden="true">?</span><span className="sr-only">Lücke</span></td>
                  ) : (
                    <td key={j}><Text>{w}</Text></td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {beschriftung && <figcaption><Text>{beschriftung}</Text></figcaption>}
    </figure>
  );
}
