// Written addition/subtraction: the numbers stand below each other,
// aligned at the comma ("Komma unter Komma"). Missing places after the
// comma are shown as light zeros, so students see why they may add them.

import { Text } from "./Text";

interface Props {
  zahlen: string[];
  rechenzeichen: "+" | "−";
  ergebnis?: string;
  beschriftung?: string;
}

function teile(zahl: string): [string, string] {
  const [vor, nach = ""] = zahl.trim().replace(".", ",").split(",");
  return [vor, nach];
}

export function rechnungBeschreibung({ zahlen, rechenzeichen, ergebnis }: Props): string {
  const zeichen = rechenzeichen === "+" ? " plus " : " minus ";
  const art = zahlen.some((z) => /[,.]/.test(z)) ? "Komma unter Komma" : "Stelle unter Stelle";
  return `Schriftliche Rechnung, ${art}: ${zahlen.join(zeichen)}${ergebnis ? ` gleich ${ergebnis}` : ""}`;
}

export function Rechnung(props: Props) {
  const { zahlen, rechenzeichen, ergebnis, beschriftung } = props;
  const zeilen = [...zahlen, ...(ergebnis ? [ergebnis] : [])].map(teile);
  const nachMax = Math.max(...zeilen.map(([, n]) => n.length));
  const zeile = ([vor, nach]: [string, string], i: number, art: string, zeichen = "") => (
    <tr key={i} className={art}>
      <td className="rechnung-zeichen">{zeichen}</td>
      <td className="rechnung-vor">{vor}</td>
      <td className="rechnung-komma">{nachMax > 0 ? "," : ""}</td>
      <td className="rechnung-nach">
        {nach}
        {nach.length < nachMax && <span className="rechnung-null">{"0".repeat(nachMax - nach.length)}</span>}
      </td>
    </tr>
  );
  return (
    <figure className="rechnung" role="img" aria-label={rechnungBeschreibung(props)}>
      <table aria-hidden="true">
        <tbody>
          {zahlen.map((z, i) => zeile(teile(z), i, "", i === zahlen.length - 1 ? rechenzeichen : ""))}
          <tr className="rechnung-strich"><td colSpan={4} /></tr>
          {ergebnis ? zeile(teile(ergebnis), zahlen.length, "rechnung-ergebnis") : (
            <tr className="rechnung-ergebnis"><td colSpan={4}>&nbsp;</td></tr>
          )}
        </tbody>
      </table>
      {beschriftung && <figcaption><Text>{beschriftung}</Text></figcaption>}
    </figure>
  );
}
