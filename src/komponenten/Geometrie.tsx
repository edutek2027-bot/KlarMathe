import type { Bild } from "../inhalt/schema";

// Geometry on squared paper or in a coordinate system (first quadrant), as in
// Austrian exercise books: points, segments, rays, lines, polygons, angle arcs
// and right-angle marks. Coordinates are in squares (Kästchen); y goes up.
// The picture is one image for screen readers, described by "beschreibung".

type GeometrieDaten = Extract<Bild, { art: "geometrie" }>;
type P = readonly [number | string, number | string];

const U = 36; // one square in SVG units
const RAND = 30;

const n = (v: number | string) => Number(v);

/** part of the infinite line through p with direction d that lies inside the box; t from tmin */
function abschnitt(p: [number, number], d: [number, number], b: number, h: number, nurVorwaerts: boolean): [number, number] {
  let lo = nurVorwaerts ? 0 : -Infinity;
  let hi = Infinity;
  for (const [pi, di, max] of [[p[0], d[0], b], [p[1], d[1], h]] as const) {
    if (Math.abs(di) < 1e-9) continue;
    const t1 = (0 - pi) / di, t2 = (max - pi) / di;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  return [lo, hi];
}

export function Geometrie({ breite, hoehe, hintergrund, ursprung, elemente, beschreibung, beschriftung }: GeometrieDaten) {
  const X = (x: number) => RAND + x * U;
  const Y = (y: number) => RAND + (hoehe - y) * U;
  const pt = (q: P): [number, number] => [n(q[0]), n(q[1])];
  const W = breite * U + 2 * RAND;
  const H = hoehe * U + 2 * RAND;
  const koordinaten = hintergrund === "koordinaten";
  const [ox, oy] = ursprung ?? [0, 0];

  const linie = (a: [number, number], d: [number, number], vorwaerts: boolean) => {
    const [lo, hi] = abschnitt(a, d, breite, hoehe, vorwaerts);
    return [a[0] + lo * d[0], a[1] + lo * d[1], a[0] + hi * d[0], a[1] + hi * d[1]] as const;
  };
  /** a name next to a point, pushed away from the direction (dx, dy) */
  const marke = (x: number, y: number, text: string, key: string, dx = 0.7, dy = 0.7, klasse = "geo-name") => {
    const l = Math.hypot(dx, dy) || 1;
    // labels clearly to the left or right start at the line, so longer texts ("8 cm") never cover it
    const seitlich = Math.abs(dx / l) > 0.8;
    const anker = seitlich ? (dx > 0 ? "start" : "end") : "middle";
    return (
      <text key={key} x={X(x) + (dx / l) * (seitlich ? 8 : 16)} y={Y(y) - (dy / l) * 16 + 6} className={klasse} textAnchor={anker}>{text}</text>
    );
  };

  return (
    <figure className="geometrie">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={beschreibung} style={{ maxWidth: `${W * 1.1}px` }}>
        {hintergrund !== "leer" && (
          <g className="geo-raster">
            {Array.from({ length: breite + 1 }, (_, i) => <line key={`v${i}`} x1={X(i)} x2={X(i)} y1={Y(0)} y2={Y(hoehe)} />)}
            {Array.from({ length: hoehe + 1 }, (_, i) => <line key={`h${i}`} x1={X(0)} x2={X(breite)} y1={Y(i)} y2={Y(i)} />)}
          </g>
        )}
        {koordinaten && (
          <g className="geo-achsen">
            <line x1={X(0)} y1={Y(oy)} x2={X(breite) + 14} y2={Y(oy)} />
            <line x1={X(ox)} y1={Y(0)} x2={X(ox)} y2={Y(hoehe) - 14} />
            <path d={`M${X(breite) + 18} ${Y(oy)} l-10 -5 v10 Z`} />
            <path d={`M${X(ox)} ${Y(hoehe) - 18} l-5 10 h10 Z`} />
            {Array.from({ length: breite + 1 }, (_, i) => (i === ox && (ox > 0 || oy > 0) ? null :
              <text key={`x${i}`} x={X(i)} y={Y(oy) + 20} textAnchor="middle">{String(i - ox).replace("-", "−")}</text>))}
            {Array.from({ length: hoehe + 1 }, (_, i) => (i === oy ? null :
              <text key={`y${i}`} x={X(ox) - 9} y={Y(i) + 5} textAnchor="end">{String(i - oy).replace("-", "−")}</text>))}
            {(ox > 0 || oy > 0) && <text x={X(ox) - 9} y={Y(oy) + 20} textAnchor="end">0</text>}
            <text x={X(breite) + 8} y={Y(oy) - 10} className="geo-achsname">x</text>
            <text x={X(ox) + 10} y={Y(hoehe) - 6} className="geo-achsname">y</text>
          </g>
        )}
        {elemente.map((e, i) => {
          const k = `e${i}`;
          switch (e.typ) {
            case "vieleck": {
              const pkt = e.punkte.map(pt);
              const mx = pkt.reduce((s, q) => s + q[0], 0) / pkt.length, my = pkt.reduce((s, q) => s + q[1], 0) / pkt.length;
              return (
                <g key={k}>
                  <polygon points={pkt.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ")} className="geo-flaeche" />
                  {e.name && <text x={X(mx)} y={Y(my) + 6} textAnchor="middle" className="geo-name">{e.name}</text>}
                </g>
              );
            }
            case "kreis": {
              const [mx, my] = pt(e.mitte);
              const r = e.radius * U;
              if (e.ausschnitt === undefined) {
                return (
                  <g key={k}>
                    <circle cx={X(mx)} cy={Y(my)} r={r} className={e.leer ? "geo-loch" : "geo-flaeche"} />
                    <circle cx={X(mx)} cy={Y(my)} r={2.5} className="geo-linie-ende" />
                    {e.name && <text x={X(mx)} y={Y(my) + 22} textAnchor="middle" className="geo-name">{e.name}</text>}
                  </g>
                );
              }
              const w = (e.ausschnitt * Math.PI) / 180;
              const ex = X(mx) + r * Math.cos(w), ey = Y(my) - r * Math.sin(w);
              return (
                <g key={k}>
                  <circle cx={X(mx)} cy={Y(my)} r={r} className="geo-hilfslinie" fill="none" />
                  <path d={`M${X(mx)} ${Y(my)} L${X(mx) + r} ${Y(my)} A${r} ${r} 0 ${e.ausschnitt > 180 ? 1 : 0} 0 ${ex} ${ey} Z`} className="geo-flaeche" />
                  {e.name && <text x={X(mx) + r * 0.55 * Math.cos(w / 2)} y={Y(my) - r * 0.55 * Math.sin(w / 2) + 6} textAnchor="middle" className="geo-name">{e.name}</text>}
                </g>
              );
            }
            case "koerper": {
              // oblique view: circles become ellipses with ry = 0.3 · r
              const [mx, my] = pt(e.mitte);
              const r = e.radius * U, ry = r * 0.3;
              const cx = X(mx), cy = Y(my);
              if (e.form === "kugel") {
                return (
                  <g key={k}>
                    <circle cx={cx} cy={cy} r={r} className="geo-flaeche" />
                    <path d={`M${cx - r} ${cy} A${r} ${ry} 0 0 1 ${cx + r} ${cy}`} className="geo-hilfslinie" fill="none" />
                    <path d={`M${cx - r} ${cy} A${r} ${ry} 0 0 0 ${cx + r} ${cy}`} className="geo-kante" />
                    {/* radius drawn diagonally up to the right, so its label stays clear of the equator */}
                    <line x1={cx} y1={cy} x2={cx + r * 0.707} y2={cy - r * 0.707} className="geo-linie" />
                    <circle cx={cx} cy={cy} r={3.5} className="geo-linie-ende" />
                    {e.rText && <text x={cx + r * 0.33} y={cy - r * 0.38 - 6} textAnchor="end" className="geo-mass">{e.rText}</text>}
                  </g>
                );
              }
              const h = (e.hoehe ?? 0) * U, top = cy - h;
              const zyl = e.form === "zylinder";
              const umriss = zyl
                ? `M${cx - r} ${cy} L${cx - r} ${top} A${r} ${ry} 0 0 1 ${cx + r} ${top} L${cx + r} ${cy} A${r} ${ry} 0 0 1 ${cx - r} ${cy} Z`
                : `M${cx - r} ${cy} L${cx} ${top} L${cx + r} ${cy} A${r} ${ry} 0 0 1 ${cx - r} ${cy} Z`;
              return (
                <g key={k}>
                  <path d={umriss} className="geo-flaeche" />
                  {zyl && <ellipse cx={cx} cy={top} rx={r} ry={ry} className="geo-kante" />}
                  <path d={`M${cx - r} ${cy} A${r} ${ry} 0 0 1 ${cx + r} ${cy}`} className="geo-hilfslinie" fill="none" />
                  <line x1={cx} y1={cy} x2={cx} y2={top} className="geo-hilfslinie" />
                  <line x1={cx} y1={cy} x2={cx + r} y2={cy} className="geo-linie" />
                  <circle cx={cx} cy={cy} r={3.5} className="geo-linie-ende" />
                  {e.rText && <text x={cx + r / 2} y={cy + 21} textAnchor="middle" className="geo-mass">{e.rText}</text>}
                  {e.hText && <text x={cx - 8} y={(cy + top) / 2 + 6} textAnchor="end" className="geo-mass">{e.hText}</text>}
                </g>
              );
            }
            case "strecke": {
              const [a, b] = [pt(e.von), pt(e.bis)];
              const d: [number, number] = [b[0] - a[0], b[1] - a[1]];
              return (
                <g key={k}>
                  <line x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} className={e.gestrichelt ? "geo-hilfslinie" : "geo-linie"} />
                  {e.endpunkte && !e.gestrichelt && [a, b].map((q, j) => <circle key={j} cx={X(q[0])} cy={Y(q[1])} r={3.5} className="geo-linie-ende" />)}
                  {e.name && marke((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, e.name, "n", -d[1], d[0], "geo-mass")}
                </g>
              );
            }
            case "strahl":
            case "gerade": {
              const [a, b] = e.typ === "strahl" ? [pt(e.von), pt(e.durch)] : [pt(e.durch[0]), pt(e.durch[1])];
              const d: [number, number] = [b[0] - a[0], b[1] - a[1]];
              const [x1, y1, x2, y2] = linie(a, d, e.typ === "strahl");
              return (
                <g key={k}>
                  <line x1={X(x1)} y1={Y(y1)} x2={X(x2)} y2={Y(y2)} className="geo-linie" />
                  {e.typ === "strahl" && <circle cx={X(a[0])} cy={Y(a[1])} r={3.5} className="geo-linie-ende" />}
                  {e.name && marke(x2 - d[0] * 0.08, y2 - d[1] * 0.08, e.name, "n", -d[1], d[0], "geo-name geo-kursiv")}
                </g>
              );
            }
            case "rechterWinkel":
            case "winkel": {
              const s = pt(e.bei), a = pt(e.a), b = pt(e.b);
              const ua = [a[0] - s[0], a[1] - s[1]], ub = [b[0] - s[0], b[1] - s[1]];
              const la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
              const ea = [ua[0] / la, ua[1] / la], eb = [ub[0] / lb, ub[1] / lb];
              if (e.typ === "rechterWinkel") {
                const r = 0.38;
                const q = (f: number, g: number) => `${X(s[0] + ea[0] * f + eb[0] * g)},${Y(s[1] + ea[1] * f + eb[1] * g)}`;
                return (
                  <g key={k} className="geo-winkel">
                    <polyline points={`${q(r, 0)} ${q(r, r)} ${q(0, r)}`} fill="none" />
                    <circle cx={X(s[0] + (ea[0] + eb[0]) * r * 0.5)} cy={Y(s[1] + (ea[1] + eb[1]) * r * 0.5)} r={2.2} />
                  </g>
                );
              }
              // arc counter-clockwise from direction a to direction b
              const wa = Math.atan2(ea[1], ea[0]);
              let wb = Math.atan2(eb[1], eb[0]);
              while (wb <= wa) wb += 2 * Math.PI;
              const r = Math.min(0.9, la * 0.6, lb * 0.6);
              const gross = wb - wa > Math.PI ? 1 : 0;
              const bx = (w: number, f = r) => X(s[0] + Math.cos(w) * f), by = (w: number, f = r) => Y(s[1] + Math.sin(w) * f);
              const mitte = (wa + wb) / 2;
              return (
                <g key={k}>
                  {e.schenkel && (
                    <>
                      <line x1={X(s[0])} y1={Y(s[1])} x2={X(a[0])} y2={Y(a[1])} className="geo-linie" />
                      <line x1={X(s[0])} y1={Y(s[1])} x2={X(b[0])} y2={Y(b[1])} className="geo-linie" />
                    </>
                  )}
                  <path d={`M${X(s[0])} ${Y(s[1])} L${bx(wa)} ${by(wa)} A${r * U} ${r * U} 0 ${gross} 0 ${bx(wb)} ${by(wb)} Z`} className="geo-winkelbogen" />
                  {e.name && <text x={bx(mitte, r + 0.55)} y={by(mitte, r + 0.55) + 6} textAnchor="middle" className="geo-name">{e.name}</text>}
                </g>
              );
            }
            case "winkelGrad": {
              const s0 = pt(e.bei);
              const g = n(e.grad), st = n(e.start);
              const rad = (w: number) => (w * Math.PI) / 180;
              const ende = (w: number, l = e.laenge): [number, number] => [s0[0] + l * Math.cos(rad(w)), s0[1] + l * Math.sin(rad(w))];
              const [a, b] = [ende(st), ende(st + g)];
              const r = Math.min(0.9, e.laenge * 0.4);
              const mitte = st + g / 2;
              const lbl = ende(mitte, r + (g < 40 ? 0.95 : 0.6));
              let bogen;
              if (Math.abs(g - 90) < 0.01) {
                const q = (f: number, h: number) => ende(st, f)[0] - s0[0] + ende(st + 90, h)[0];
                const qy = (f: number, h: number) => ende(st, f)[1] - s0[1] + ende(st + 90, h)[1];
                const rr = 0.38;
                bogen = (
                  <g className="geo-winkel">
                    <polyline points={`${X(q(rr, 0))},${Y(qy(rr, 0))} ${X(q(rr, rr))},${Y(qy(rr, rr))} ${X(q(0, rr))},${Y(qy(0, rr))}`} fill="none" />
                    <circle cx={X(q(rr / 2, rr / 2))} cy={Y(qy(rr / 2, rr / 2))} r={2.2} />
                  </g>
                );
              } else if (g >= 359.99) {
                bogen = <circle cx={X(s0[0])} cy={Y(s0[1])} r={r * U} className="geo-winkelbogen" />;
              } else if (g > 0) {
                const [p1, p2] = [ende(st, r), ende(st + g, r)];
                bogen = <path d={`M${X(s0[0])} ${Y(s0[1])} L${X(p1[0])} ${Y(p1[1])} A${r * U} ${r * U} 0 ${g > 180 ? 1 : 0} 0 ${X(p2[0])} ${Y(p2[1])} Z`} className="geo-winkelbogen" />;
              }
              return (
                <g key={k}>
                  {bogen}
                  {e.schenkel && (
                    <>
                      <line x1={X(s0[0])} y1={Y(s0[1])} x2={X(a[0])} y2={Y(a[1])} className="geo-linie" />
                      <line x1={X(s0[0])} y1={Y(s0[1])} x2={X(b[0])} y2={Y(b[1])} className="geo-linie" />
                    </>
                  )}
                  {e.name && <text x={X(lbl[0])} y={Y(lbl[1]) + 6} textAnchor="middle" className="geo-name">{e.name}</text>}
                </g>
              );
            }
            case "winkelmesser": {
              const [cx, cy] = pt(e.bei);
              const R = e.radius;
              const auf = (w: number, f: number): [number, number] => [X(cx + f * Math.cos((w * Math.PI) / 180)), Y(cy + f * Math.sin((w * Math.PI) / 180))];
              const [l, r] = [auf(180, R), auf(0, R)];
              return (
                <g key={k} className="geo-messer">
                  <path d={`M${l[0]} ${l[1]} A${R * U} ${R * U} 0 0 1 ${r[0]} ${r[1]} Z`} className="geo-messer-flaeche" />
                  {Array.from({ length: 37 }, (_, i) => {
                    const w = i * 5;
                    const lang = w % 10 === 0 ? (w % 30 === 0 ? 0.42 : 0.28) : 0.16;
                    const [x1, y1] = auf(w, R), [x2, y2] = auf(w, R - lang);
                    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
                  })}
                  {Array.from({ length: 19 }, (_, i) => {
                    const w = i * 10;
                    // big protractors: outer scale every 10°, otherwise every 30°; inner scale every 30°
                    const aussen = R >= 5 || w % 30 === 0;
                    const [ax, ay] = auf(w, R - 0.72), [ix, iy] = auf(w, R - 1.35);
                    return (
                      <g key={`t${i}`}>
                        {aussen && <text x={ax} y={ay + 5} textAnchor="middle" className="geo-messer-aussen">{w}</text>}
                        {w % 30 === 0 && <text x={ix} y={iy + 5} textAnchor="middle" className="geo-messer-innen">{180 - w}</text>}
                      </g>
                    );
                  })}
                  <circle cx={X(cx)} cy={Y(cy)} r={3} />
                </g>
              );
            }
            case "punkt": {
              const [x, y] = pt(e.bei);
              return (
                <g key={k}>
                  <path d={`M${X(x) - 6} ${Y(y) - 6} l12 12 M${X(x) + 6} ${Y(y) - 6} l-12 12`} className="geo-punkt" />
                  {e.name && (() => {
                    const seite = e.namenSeite;
                    const dx = seite ? (seite.endsWith("links") ? -0.7 : 0.7) : x >= breite - 0.5 ? -0.7 : 0.7;
                    const dy = seite ? (seite.startsWith("unten") ? -0.7 : 0.7) : y >= hoehe - 0.5 ? -0.7 : 0.7;
                    return marke(x, y, e.name, "n", dx, dy);
                  })()}
                </g>
              );
            }
          }
        })}
      </svg>
      {beschriftung && <figcaption>{beschriftung}</figcaption>}
    </figure>
  );
}
