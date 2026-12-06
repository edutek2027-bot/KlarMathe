// Placeholders in templates ("vorlagen"):
//
//   {a}            the fraction exactly as generated, e.g. "6/8" (not reduced)
//   {a.z} {a.n}    numerator / denominator
//   {a.gekuerzt}   reduced, e.g. "3/4"
//   {a.dezimal}    as decimal with comma, e.g. "0,75"
//   {a.gemischt}   as mixed number, e.g. "1 1/2"
//   {k}            a whole-number parameter
//   {a.n*k}        small calculations with + - * / and brackets, e.g. {a+b}, {(a.z+1)*2}
//                  (the result is written reduced, e.g. {a*2} -> "3/2")

import { Bruch } from "../mathe/bruch";
import { bruchAlsDezimal, formatiereGemischt } from "../mathe/format";

/** generated values: fractions keep the numbers as generated (not reduced) */
export type Parameterwert = { art: "bruch"; z: number; n: number } | { art: "ganz"; wert: number };
export type Kontext = Record<string, Parameterwert>;

export class PlatzhalterFehler extends Error {}

function wertAlsBruch(p: Parameterwert): Bruch {
  return p.art === "bruch" ? Bruch.von(p.z, p.n) : Bruch.ganz(p.wert);
}

function holeParameter(name: string, kontext: Kontext): Parameterwert {
  const p = kontext[name];
  if (!p) throw new PlatzhalterFehler(`Parameter „${name}“ ist nicht definiert.`);
  return p;
}

// --- tiny expression parser (+ - * / and brackets on exact fractions) -------

type Token = { art: "zahl"; wert: number } | { art: "name"; wert: string } | { art: "op"; wert: string };

function zerlege(ausdruck: string): Token[] {
  const tokens: Token[] = [];
  const re = /\s*(?:(\d+)|([a-z](?:\.(?:z|n))?)|([-+*/()]))/y;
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

function rechne(ausdruck: string, kontext: Kontext): Bruch {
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
      if (p.art !== "bruch") throw new PlatzhalterFehler(`„${name}“ ist eine ganze Zahl und hat kein „.${teil}“.`);
      return Bruch.ganz(teil === "z" ? p.z : p.n);
    }
    if (t.wert === "-") return Bruch.ganz(0).minus(faktor());
    if (t.wert === "(") {
      const w = summe();
      if (tokens[i++]?.wert !== ")") throw fehler();
      return w;
    }
    throw fehler();
  };
  const produkt = (): Bruch => {
    let w = faktor();
    while (tokens[i]?.art === "op" && (tokens[i].wert === "*" || tokens[i].wert === "/")) {
      const op = tokens[i++].wert;
      w = op === "*" ? w.mal(faktor()) : w.durch(faktor());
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

/** Value of one placeholder (without braces) as text. */
export function platzhalterText(inhalt: string, kontext: Kontext): string {
  const einfach = inhalt.trim().match(/^([a-z])(?:\.(z|n|gekuerzt|dezimal|gemischt))?$/);
  if (einfach) {
    const p = holeParameter(einfach[1], kontext);
    const teil = einfach[2];
    if (p.art === "ganz") {
      if (teil) throw new PlatzhalterFehler(`„${einfach[1]}“ ist eine ganze Zahl und hat kein „.${teil}“.`);
      return String(p.wert);
    }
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
