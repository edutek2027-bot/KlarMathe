// Charts for the topic "Daten": a tally chart (Strichliste) as a real table,
// and column/bar charts (Säulen-/Balkendiagramm) as SVG with a value axis and
// grid lines like in Austrian schoolbooks. Screen readers get all values.

import type { Bild } from "../inhalt/schema";
import { Text } from "./Text";

type Props = Extract<Bild, { art: "diagramm" }>;
type Kategorie = { name: string; wert: number };

const SCHRITTE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];

/** distance between grid lines: the given one or the smallest "nice" one with at most 10 lines */
export function skalaFuer(max: number, skala?: number): number {
  if (skala) return skala;
  return SCHRITTE.find((s) => max / s <= 10) ?? 500;
}

const FORM_NAME = { strichliste: "Strichliste", saeulen: "Säulendiagramm", balken: "Balkendiagramm", kreis: "Kreisdiagramm" } as const;

/** colours for pie slices: clearly different hues, all dark enough for white borders between slices */
const KREIS_FARBEN = ["#2a7f6f", "#e8833a", "#3f6fb5", "#d9b23a", "#8b5fb3", "#c4453c", "#7d8a85"];

/** share in percent, written like "25 %" or "12,5 %" */
export function anteilText(wert: number, summe: number): string {
  return `${String(Number(((wert / summe) * 100).toFixed(1))).replace(".", ",")} %`;
}

export function diagrammBeschreibung(b: Props): string {
  const summe = b.kategorien.reduce((s, k) => s + Number(k.wert), 0) || 1;
  const werte = b.kategorien.map((k) => `${k.name} ${b.form === "kreis" ? anteilText(Number(k.wert), summe) : k.wert}`).join(", ");
  return `${FORM_NAME[b.form]}${b.achse ? ` (${b.achse})` : ""}: ${werte}`;
}

/** tally marks: groups of five (four upright strokes, the fifth across) */
function Striche({ n }: { n: number }) {
  const gruppen = Math.ceil(n / 5);
  const breite = Math.max(1, gruppen) * 34;
  const teile = [];
  for (let g = 0; g < gruppen; g++) {
    const x0 = g * 34 + 4;
    const anzahl = Math.min(5, n - g * 5);
    for (let i = 0; i < Math.min(4, anzahl); i++) teile.push(<line key={`${g}-${i}`} x1={x0 + i * 6} x2={x0 + i * 6} y1={3} y2={23} />);
    if (anzahl === 5) teile.push(<line key={`${g}-q`} x1={x0 - 3} x2={x0 + 21} y1={20} y2={6} />);
  }
  return (
    <svg className="diag-striche" viewBox={`0 0 ${breite} 26`} width={breite} height={26} aria-hidden="true">
      {teile}
    </svg>
  );
}

function Strichliste({ kategorien, werteZeigen, achse }: { kategorien: Kategorie[]; werteZeigen: boolean; achse?: string }) {
  return (
    <div className="tabelle-rahmen">
      <table className="wertetabelle diag-strichliste">
        {achse && <caption className="sr-only">{achse}</caption>}
        <tbody>
          {kategorien.map((k, i) => (
            <tr key={i}>
              <th scope="row"><Text>{k.name}</Text></th>
              <td className="diag-strich-zelle"><Striche n={k.wert} /><span className="sr-only">{k.wert} Striche</span></td>
              {werteZeigen && <td>{k.wert}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Saeulen({ kategorien, skala, achse, werteZeigen }: { kategorien: Kategorie[]; skala: number; achse?: string; werteZeigen: boolean }) {
  const max = Math.max(...kategorien.map((k) => k.wert), 1);
  const oben = Math.max(skala, Math.ceil(max / skala) * skala);
  const L = 18 + String(oben).length * 9, T = (achse ? 30 : 14) + (werteZeigen ? 14 : 0), PH = 190, SLOT = 64, SB = 36, B = 40;
  const W = L + kategorien.length * SLOT + 10, H = T + PH + B;
  const y = (v: number) => T + PH - (v / oben) * PH;
  const linien = Array.from({ length: oben / skala + 1 }, (_, i) => i * skala);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: `${W * 1.15}px` }} aria-hidden="true">
      {achse && <text x={4} y={16} className="diag-achse">{achse}</text>}
      {linien.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - 6} y1={y(v)} y2={y(v)} className="diag-gitter" />
          <text x={L - 6} y={y(v) + 5} textAnchor="end" className="diag-zahl">{v}</text>
        </g>
      ))}
      {kategorien.map((k, i) => {
        const x = L + i * SLOT + (SLOT - SB) / 2;
        const lang = k.name.length > 8;
        return (
          <g key={i}>
            {k.wert > 0 && <rect x={x} y={y(k.wert)} width={SB} height={(k.wert / oben) * PH} className="diag-saeule" />}
            {werteZeigen && <text x={x + SB / 2} y={y(k.wert) - 5} textAnchor="middle" className="diag-wert">{k.wert}</text>}
            <text x={x + SB / 2} y={T + PH + 20} textAnchor="middle" className="diag-name" style={lang ? { fontSize: `${Math.max(9, 96 / k.name.length)}px` } : undefined}>{k.name}</text>
          </g>
        );
      })}
      <line x1={L} x2={L} y1={T - 4} y2={T + PH} className="diag-achslinie" />
      <line x1={L} x2={W - 6} y1={T + PH} y2={T + PH} className="diag-achslinie" />
    </svg>
  );
}

function Balken({ kategorien, skala, achse, werteZeigen }: { kategorien: Kategorie[]; skala: number; achse?: string; werteZeigen: boolean }) {
  const max = Math.max(...kategorien.map((k) => k.wert), 1);
  const oben = Math.max(skala, Math.ceil(max / skala) * skala);
  const L = 12 + Math.max(...kategorien.map((k) => k.name.length)) * 8.5, PW = 220, ZEILE = 34, BH = 20, T = 8;
  const W = L + PW + 24, H = T + kategorien.length * ZEILE + (achse ? 46 : 28);
  const x = (v: number) => L + (v / oben) * PW;
  const linien = Array.from({ length: oben / skala + 1 }, (_, i) => i * skala);
  const unten = T + kategorien.length * ZEILE;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: `${W * 1.15}px` }} aria-hidden="true">
      {linien.map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={T} y2={unten} className="diag-gitter" />
          <text x={x(v)} y={unten + 18} textAnchor="middle" className="diag-zahl">{v}</text>
        </g>
      ))}
      {kategorien.map((k, i) => {
        const y = T + i * ZEILE + (ZEILE - BH) / 2;
        return (
          <g key={i}>
            <text x={L - 8} y={y + BH / 2 + 5} textAnchor="end" className="diag-name">{k.name}</text>
            {k.wert > 0 && <rect x={L} y={y} width={(k.wert / oben) * PW} height={BH} className="diag-saeule" />}
            {werteZeigen && <text x={x(k.wert) + 5} y={y + BH / 2 + 5} className="diag-wert">{k.wert}</text>}
          </g>
        );
      })}
      <line x1={L} x2={L} y1={T} y2={unten} className="diag-achslinie" />
      <line x1={L} x2={L + PW + 4} y1={unten} y2={unten} className="diag-achslinie" />
      {achse && <text x={L + PW / 2} y={unten + 38} textAnchor="middle" className="diag-achse">{achse}</text>}
    </svg>
  );
}

function Kreis({ kategorien, werteZeigen }: { kategorien: Kategorie[]; werteZeigen: boolean }) {
  const summe = kategorien.reduce((s, k) => s + k.wert, 0) || 1;
  const R = 92, CX = 100, CY = 104, LX = 222, ZEILE = 26;
  const H = Math.max(2 * CY, 20 + kategorien.length * ZEILE);
  const W = LX + 18 + Math.max(...kategorien.map((k) => k.name.length + (werteZeigen ? 8 : 0))) * 8.2;
  let start = 0;
  const punkt = (a: number, r = R) => [CX + r * Math.sin(a * 2 * Math.PI), CY - r * Math.cos(a * 2 * Math.PI)] as const;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: `${W * 1.15}px` }} aria-hidden="true">
      {kategorien.map((k, i) => {
        const anteil = k.wert / summe;
        const a0 = start;
        start += anteil;
        if (anteil <= 0) return null;
        const farbe = KREIS_FARBEN[i % KREIS_FARBEN.length];
        const [x0, y0] = punkt(a0), [x1, y1] = punkt(a0 + anteil);
        const [tx, ty] = punkt(a0 + anteil / 2, R * 0.62);
        return (
          <g key={i}>
            {anteil >= 0.9999
              ? <circle cx={CX} cy={CY} r={R} fill={farbe} className="diag-sektor" />
              : <path d={`M${CX} ${CY} L${x0} ${y0} A${R} ${R} 0 ${anteil > 0.5 ? 1 : 0} 1 ${x1} ${y1} Z`} fill={farbe} className="diag-sektor" />}
            {werteZeigen && anteil >= 0.08 && <text x={tx} y={ty + 5} textAnchor="middle" className="diag-sektor-text">{anteilText(k.wert, summe)}</text>}
          </g>
        );
      })}
      {kategorien.map((k, i) => {
        const y = (H - kategorien.length * ZEILE) / 2 + i * ZEILE;
        return (
          <g key={`l${i}`}>
            <rect x={LX} y={y + 4} width={16} height={16} rx={3} fill={KREIS_FARBEN[i % KREIS_FARBEN.length]} />
            <text x={LX + 24} y={y + 17} className="diag-name">{k.name}{werteZeigen ? ` (${anteilText(k.wert, summe)})` : ""}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Diagramm(b: Props) {
  const kategorien = b.kategorien.map((k) => ({ name: k.name, wert: Number(k.wert) }));
  const skala = skalaFuer(Math.max(...kategorien.map((k) => k.wert), 1), b.skala);
  return (
    <figure className="diagramm" role={b.form === "strichliste" ? undefined : "img"} aria-label={b.form === "strichliste" ? undefined : diagrammBeschreibung(b)}>
      {b.form === "strichliste" ? (
        <Strichliste kategorien={kategorien} werteZeigen={b.werteZeigen} achse={b.achse} />
      ) : b.form === "kreis" ? (
        <Kreis kategorien={kategorien} werteZeigen={b.werteZeigen} />
      ) : b.form === "saeulen" ? (
        <Saeulen kategorien={kategorien} skala={skala} achse={b.achse} werteZeigen={b.werteZeigen} />
      ) : (
        <Balken kategorien={kategorien} skala={skala} achse={b.achse} werteZeigen={b.werteZeigen} />
      )}
      {b.beschriftung && <figcaption><Text>{b.beschriftung}</Text></figcaption>}
    </figure>
  );
}
