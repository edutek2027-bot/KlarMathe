// Placeholders in templates ("vorlagen"):
//
//   {a}            the fraction exactly as generated, e.g. "6/8" (not reduced)
//   {a.z} {a.n}    numerator / denominator
//   {a.gekuerzt}   reduced, e.g. "3/4"
//   {a.dezimal}    as decimal with comma, e.g. "0,75"
//   {a.gemischt}   as mixed number, e.g. "1 1/2"
//   {a.runden1}    rounded to 1 decimal place (runden0 … runden3), e.g. "0,4"
//   {a.abschneiden1} cut off after 1 place (abschneiden0 … abschneiden3) – for typical mistakes
//   {k}            a whole-number parameter
//   {e.von}        a field of a "wahl" parameter (one entry chosen from a list); number fields
//                  can be used in calculations, e.g. {k*e.f}
//   {dez: a*10}    a calculation, written as decimal number ("3,5" instead of "7/2")
//   {gem: a+b}     a calculation, written as mixed number ("1 1/4" instead of "5/4")
// Decimal parameters ("dezimal"): {a} is the decimal with all its places, e.g. "0,35";
//   {a.z}/{a.n} give the Zehnerbruch, e.g. 35 and 100.
//   {a.n*k}        small calculations with + - * / and brackets, e.g. {a+b}, {(a.z+1)*2}
//                  (the result is written reduced, e.g. {a*2} -> "3/2")

import { Bruch } from "../mathe/bruch";
import { bruchAlsDezimal, formatiereGemischt } from "../mathe/format";

/** generated values: fractions keep the numbers as generated (not reduced) */
export type Parameterwert =
  | { art: "bruch"; z: number; n: number }
  | { art: "ganz"; wert: number }
  /** decimal z/n with n = 10^stellen, e.g. 0,35 = 35/100 */
  | { art: "dezimal"; z: number; n: number; stellen: number }
  /** one entry from a list, e.g. { von: "m", nach: "cm", f: 100 } */
  | { art: "wahl"; werte: Record<string, string | number> };
export type Kontext = Record<string, Parameterwert>;

export class PlatzhalterFehler extends Error {}

function wertAlsBruch(p: Parameterwert): Bruch {
  if (p.art === "wahl") throw new PlatzhalterFehler("Ein Auswahl-Parameter hat keinen Zahlenwert – nimm ein Feld, z. B. {e.f}.");
  return p.art === "ganz" ? Bruch.ganz(p.wert) : Bruch.von(p.z, p.n);
}

function wahlFeld(name: string, p: Extract<Parameterwert, { art: "wahl" }>, feld: string): string | number {
  if (!(feld in p.werte)) throw new PlatzhalterFehler(`„${name}“ hat kein Feld „${feld}“.`);
  return p.werte[feld];
}

function holeParameter(name: string, kontext: Kontext): Parameterwert {
  const p = kontext[name];
  if (!p) throw new PlatzhalterFehler(`Parameter „${name}“ ist nicht definiert.`);
  return p;
}

// --- tiny expression parser (+ - * / ^ and brackets on exact fractions) -----

type Token = { art: "zahl"; wert: number } | { art: "name"; wert: string } | { art: "op"; wert: string };

function zerlege(ausdruck: string): Token[] {
  const tokens: Token[] = [];
  const re = /\s*(?:(\d+)|([a-z](?:\.[a-z]+)?)|([-+*/()^]))/y;
  let pos = 0;
  while (pos < ausdruck.length) {
    if (/^\s+$/.test(ausdruck.slice(pos))) break;
    re.lastIndex = pos;
    const m = re.exec(ausdruck);
    if (!m) throw new PlatzhalterFehler(`Unverständlicher Platzhalter „{${ausdruck}}“.`);
    if (m[1]) tokens.push({ art: "zahl", wert: Number(m[1]) });
    else if (m[2]) tokens.push({ art: "name", wert: m[2] });
    else tokens.push({ art: "op", wert: m[3] });
    pos = re.lastIndex;
  }
  return tokens;
}

export function rechne(ausdruck: string, kontext: Kontext): Bruch {
  const tokens = zerlege(ausdruck);
  let i = 0;
  const fehler = () => new PlatzhalterFehler(`Unverständlicher Platzhalter „{${ausdruck}}“.`);

  const faktor = (): Bruch => {
    const t = tokens[i++];
    if (!t) throw fehler();
    if (t.art === "zahl") return Bruch.ganz(t.wert);
    if (t.art === "name") {
      const [name, teil] = t.wert.split(".");
      const p = holeParameter(name, kontext);
      if (!teil) return wertAlsBruch(p);
      if (p.art === "wahl") {
        const w = wahlFeld(name, p, teil);
        if (typeof w !== "number") throw new PlatzhalterFehler(`„${name}.${teil}“ ist keine Zahl und kann nicht gerechnet werden.`);
        return Bruch.ganz(w);
      }
      if (teil !== "z" && teil !== "n") throw new PlatzhalterFehler(`Unverständlicher Platzhalter „{${ausdruck}}“.`);
      if (p.art === "ganz") throw new PlatzhalterFehler(`„${name}“ ist eine ganze Zahl und hat kein „.${teil}“.`);
      return Bruch.ganz(teil === "z" ? p.z : p.n);
    }
    if (t.wert === "-") return Bruch.ganz(0).minus(potenz());
    if (t.wert === "(") {
      const w = summe();
      if (tokens[i++]?.wert !== ")") throw fehler();
      return w;
    }
    throw fehler();
  };
  // a^n with a whole exponent n (|n| ≤ 30); binds stronger than the sign: -a^2 = -(a^2)
  const potenz = (): Bruch => {
    const basis = faktor();
    if (tokens[i]?.art !== "op" || tokens[i].wert !== "^") return basis;
    i++;
    const e = potenz();
    if (!e.istGanz() || Math.abs(e.zaehler) > 30) throw new PlatzhalterFehler(`Hochzahl in „{${ausdruck}}“ muss eine ganze Zahl (höchstens 30) sein.`);
    let w = Bruch.ganz(1);
    for (let k = 0; k < Math.abs(e.zaehler); k++) w = w.mal(basis);
    return e.zaehler < 0 ? Bruch.ganz(1).durch(w) : w;
  };
  const produkt = (): Bruch => {
    let w = potenz();
    while (tokens[i]?.art === "op" && (tokens[i].wert === "*" || tokens[i].wert === "/")) {
      const op = tokens[i++].wert;
      w = op === "*" ? w.mal(potenz()) : w.durch(potenz());
    }
    return w;
  };
  const summe = (): Bruch => {
    let w = produkt();
    while (tokens[i]?.art === "op" && (tokens[i].wert === "+" || tokens[i].wert === "-")) {
      const op = tokens[i++].wert;
      w = op === "+" ? w.plus(produkt()) : w.minus(produkt());
    }
    return w;
  };

  const ergebnis = summe();
  if (i !== tokens.length) throw fehler();
  return ergebnis;
}

// --- public API --------------------------------------------------------------

/** non-negative value z/n with exactly "stellen" decimal places, e.g. (35, 100, 2) -> "0,35", (1, 1, 1) -> "1,0" */
export function mitStellen(z: number, n: number, stellen: number): string {
  const faktor = 10 ** stellen;
  // z/n * 10^stellen must be a whole number here (rounded/cut values, decimals)
  const ganzzahl = Math.round((z * faktor) / n);
  const text = String(ganzzahl).padStart(stellen + 1, "0");
  return stellen === 0 ? text : `${text.slice(0, -stellen)},${text.slice(-stellen)}`;
}

/** rounds (half up, as in school) or cuts off after "stellen" places */
function aufStellen(b: Bruch, stellen: number, art: "runden" | "abschneiden"): string {
  if (b.zaehler < 0) throw new PlatzhalterFehler("Runden ist nur für positive Zahlen vorgesehen.");
  const faktor = 10 ** stellen;
  const ganz = art === "runden"
    ? Math.floor((2 * b.zaehler * faktor + b.nenner) / (2 * b.nenner))
    : Math.floor((b.zaehler * faktor) / b.nenner);
  return mitStellen(ganz, faktor, stellen);
}

/** Whole number with thin groups of three, as written in Austria: 12 345 (no-break spaces). */
export function mitTausendern(z: number): string {
  const t = String(Math.abs(z)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return z < 0 ? `−${t}` : t;
}

/** Value of one placeholder (without braces) as text. */
export function platzhalterText(inhalt: string, kontext: Kontext): string {
  const tsd = inhalt.trim().match(/^tsd:\s*(.+)$/);
  if (tsd) {
    const b = rechne(tsd[1], kontext);
    if (b.nenner !== 1) throw new PlatzhalterFehler(`„{${inhalt}}“ ist keine ganze Zahl.`);
    return mitTausendern(b.zaehler);
  }
  // money: {eur: k*1.03} -> "1 030,00" (two places, groups of three; must be whole cents)
  const eur = inhalt.trim().match(/^eur:\s*(.+)$/);
  if (eur) {
    const c = rechne(eur[1], kontext).mal(Bruch.von(100, 1));
    if (!c.istGanz()) throw new PlatzhalterFehler(`„{${inhalt}}“ ist kein Betrag in ganzen Cent.`);
    const z = Math.abs(c.zaehler);
    return `${c.zaehler < 0 ? "−" : ""}${mitTausendern(Math.floor(z / 100))},${String(z % 100).padStart(2, "0")}`;
  }
  const dez = inhalt.trim().match(/^dez:\s*(.+)$/);
  if (dez) {
    const d = bruchAlsDezimal(rechne(dez[1], kontext));
    if (d === null) throw new PlatzhalterFehler(`„{${inhalt}}“ hat keine endliche Dezimaldarstellung.`);
    return d;
  }
  // superscript for exponents: 10{hoch: n} -> "10⁶"
  const hoch = inhalt.trim().match(/^hoch:\s*(.+)$/);
  if (hoch) {
    const b = rechne(hoch[1], kontext);
    if (!b.istGanz()) throw new PlatzhalterFehler(`„{${inhalt}}“ ist keine ganze Zahl.`);
    return String(b.zaehler).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
  }
  // signed numbers for display: {neg: a-b} -> "−3", {kl: a-b} -> "(−3)" (positive numbers stay plain)
  // {vz: c} -> "+ 3" or "− 3" (operator and amount), e.g. "5x {vz: c} = 12"
  const vz = inhalt.trim().match(/^(neg|kl|vz):\s*(.+)$/);
  if (vz) {
    const b = rechne(vz[2], kontext);
    const text = (b.istGanz() ? String(b.zaehler) : (bruchAlsDezimal(b) ?? b.toString())).replace("-", "−");
    if (vz[1] === "vz") return b.zaehler < 0 ? `− ${text.slice(1)}` : `+ ${text}`;
    return vz[1] === "kl" && b.zaehler < 0 ? `(${text})` : text;
  }
  const gem = inhalt.trim().match(/^gem:\s*(.+)$/);
  if (gem) return formatiereGemischt(rechne(gem[1], kontext));
  const rund = inhalt.trim().match(/^([a-z])\.(runden|abschneiden)([0-3])$/);
  if (rund) {
    const p = holeParameter(rund[1], kontext);
    return aufStellen(wertAlsBruch(p), Number(rund[3]), rund[2] as "runden" | "abschneiden");
  }
  const feld = inhalt.trim().match(/^([a-z])\.([a-z]+)$/);
  if (feld && kontext[feld[1]]?.art === "wahl") {
    return String(wahlFeld(feld[1], kontext[feld[1]] as Extract<Parameterwert, { art: "wahl" }>, feld[2]));
  }
  const einfach = inhalt.trim().match(/^([a-z])(?:\.(z|n|gekuerzt|dezimal|gemischt))?$/);
  if (einfach) {
    const p = holeParameter(einfach[1], kontext);
    const teil = einfach[2];
    if (p.art === "wahl") throw new PlatzhalterFehler(`„${einfach[1]}“ ist eine Auswahl: Nimm ein Feld, z. B. {${einfach[1]}.von}.`);
    if (p.art === "ganz") {
      if (teil) throw new PlatzhalterFehler(`„${einfach[1]}“ ist eine ganze Zahl und hat kein „.${teil}“.`);
      return String(p.wert);
    }
    if (p.art === "dezimal" && (teil === undefined || teil === "dezimal")) return mitStellen(p.z, p.n, p.stellen);
    switch (teil) {
      case undefined:
        return p.n === 1 ? String(p.z) : `${p.z}/${p.n}`;
      case "z":
        return String(p.z);
      case "n":
        return String(p.n);
      case "gekuerzt":
        return Bruch.von(p.z, p.n).toString();
      case "gemischt":
        return formatiereGemischt(Bruch.von(p.z, p.n));
      case "dezimal": {
        const d = bruchAlsDezimal(Bruch.von(p.z, p.n));
        if (d === null) throw new PlatzhalterFehler(`${p.z}/${p.n} hat keine endliche Dezimaldarstellung.`);
        return d;
      }
    }
  }
  return rechne(inhalt, kontext).toString();
}

/** Replaces all {…} in a text. */
export function ersetzePlatzhalter(text: string, kontext: Kontext): string {
  return text.replace(/\{([^{}]*)\}/g, (_, inhalt: string) => platzhalterText(inhalt, kontext));
}

/** Replaces placeholders in all texts of an object (deep copy). */
export function ersetzeUeberall<T>(wert: T, kontext: Kontext): T {
  if (typeof wert === "string") return ersetzePlatzhalter(wert, kontext) as T;
  if (Array.isArray(wert)) return wert.map((w) => ersetzeUeberall(w, kontext)) as T;
  if (wert && typeof wert === "object") {
    return Object.fromEntries(Object.entries(wert).map(([k, w]) => [k, ersetzeUeberall(w, kontext)])) as T;
  }
  return wert;
}
