// Boxplot (Kastenschaubild) above a number axis, as in Austrian schoolbooks:
// whiskers from minimum to maximum, the box from the lower to the upper quartile,
// a line at the median. Up to three boxplots can be compared on one axis.

import type { Bild } from "../inhalt/schema";

type Props = Extract<Bild, { art: "boxplot" }>;

const zahl = (x: number) => String(Number(x.toFixed(4))).replace(".", ",").replace("-", "−");

export function boxplotBeschreibung(b: Props): string {
  const teile = b.reihen.map((r) => {
    const [mi, q1, me, q3, ma] = r.werte.map(Number);
    return `${r.name ? `${r.name}: ` : ""}Minimum ${zahl(mi)}, unteres Quartil ${zahl(q1)}, Median ${zahl(me)}, oberes Quartil ${zahl(q3)}, Maximum ${zahl(ma)}`;
  });
  return `Boxplot${b.achse ? ` (${b.achse})` : ""} – ${teile.join("; ")}`;
}

export function Boxplot(b: Props) {
  const namen = b.reihen.some((r) => r.name);
  const L = namen ? 78 : 18, R = 18, B = 340, ZEILE = 56, T = 12;
  const W = L + B + R;
  const achseY = T + b.reihen.length * ZEILE + 6;
  const H = achseY + (b.achse ? 50 : 30);
  const X = (v: number) => L + ((v - b.von) / (b.bis - b.von)) * B;
  const n = Math.round((b.bis - b.von) / b.schritt);
  return (
    <figure className="boxplot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={boxplotBeschreibung(b)} style={{ maxWidth: `${W * 1.2}px` }}>
        <g className="box-gitter">
          {Array.from({ length: n + 1 }, (_, i) => <line key={i} x1={X(b.von + i * b.schritt)} x2={X(b.von + i * b.schritt)} y1={T} y2={achseY} />)}
        </g>
        {b.reihen.map((r, i) => {
          const [mi, q1, me, q3, ma] = r.werte.map(Number);
          const m = T + i * ZEILE + ZEILE / 2, h = 17;
          return (
            <g key={i}>
              {r.name && <text x={L - 10} y={m + 5} textAnchor="end" className="box-name">{r.name}</text>}
              <line x1={X(mi)} x2={X(q1)} y1={m} y2={m} className="box-linie" />
              <line x1={X(q3)} x2={X(ma)} y1={m} y2={m} className="box-linie" />
              <line x1={X(mi)} x2={X(mi)} y1={m - h / 1.6} y2={m + h / 1.6} className="box-linie" />
              <line x1={X(ma)} x2={X(ma)} y1={m - h / 1.6} y2={m + h / 1.6} className="box-linie" />
              <rect x={X(q1)} y={m - h} width={Math.max(0, X(q3) - X(q1))} height={2 * h} className="box-kasten" />
              <line x1={X(me)} x2={X(me)} y1={m - h} y2={m + h} className="box-median" />
            </g>
          );
        })}
        <g className="box-achse">
          <line x1={L - 6} x2={L + B + 8} y1={achseY} y2={achseY} />
          {Array.from({ length: n + 1 }, (_, i) => {
            const v = b.von + i * b.schritt;
            return (
              <g key={i}>
                <line x1={X(v)} x2={X(v)} y1={achseY - 5} y2={achseY + 5} />
                <text x={X(v)} y={achseY + 21} textAnchor="middle">{n > 10 && i % 2 === 1 ? "" : zahl(v)}</text>
              </g>
            );
          })}
          {b.achse && <text x={L + B / 2} y={achseY + 43} textAnchor="middle" className="box-achsname">{b.achse}</text>}
        </g>
      </svg>
      {b.beschriftung && <figcaption>{b.beschriftung}</figcaption>}
    </figure>
  );
}
