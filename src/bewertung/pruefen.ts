// Answer checking for all pilot task types. Values are compared exactly,
// so 0,5 = 1/2 = 2/4 are all recognised as the same number.

import { Bruch, istKuerzbar } from "../mathe/bruch";
import { leseEingabe } from "../mathe/eingabe";
import type { Bewertung } from "./typen";

export const MELDUNGEN = {
  richtig: "Richtig! Gut gemacht.",
  falsch: "Das stimmt leider noch nicht. Schau dir die Aufgabe noch einmal genau an.",
  nichtGekuerzt: "Richtig gerechnet! Kürze den Bruch aber noch so weit wie möglich.",
  alsBruch: "Der Wert stimmt! Gib das Ergebnis aber als Bruch an, z. B. 3/4.",
  alsGekuerztenBruch: "Der Wert stimmt! Gib das Ergebnis aber als vollständig gekürzten Bruch an.",
  alsDezimal: "Der Wert stimmt! Gib das Ergebnis aber als Dezimalzahl an, z. B. 0,75.",
  alsGemischt: "Der Wert stimmt! Schreib das Ergebnis aber als gemischte Zahl, z. B. 1 1/2.",
  andererNenner: (n: number) => `Der Wert stimmt! Der Nenner soll aber ${n} sein.`,
  punktStattKomma: "Tipp: In Österreich schreibt man ein Komma, also 0,5 statt 0.5.",
  keineAuswahl: "Wähle zuerst eine Antwort aus.",
  auswahlTeilweise: "Ein Teil ist richtig, aber noch nicht alles. Schau dir alle Antworten noch einmal an.",
  reihenfolgeUnvollstaendig: "Ordne zuerst alle Zahlen ein.",
  markierungLeer: "Markiere zuerst Teile des Bildes.",
} as const;

// ---------------------------------------------------------------------------
// Zahl / Bruch eingeben
// ---------------------------------------------------------------------------

/**
 * beliebig  – any form with the right value (3/4, 6/8, 0,75)
 * bruch     – must be a fraction (or whole number), any denominator
 * gekuerzt  – must be a fully reduced fraction (or whole number)
 * dezimal   – must be a decimal number (or whole number)
 * gemischt  – values greater than 1 must be written as mixed number
 */
export type Antwortformat = "beliebig" | "bruch" | "gekuerzt" | "dezimal" | "gemischt";

export interface Zahlerwartung {
  wert: Bruch;
  format?: Antwortformat;
  /** If set, the fraction must be written with exactly this denominator (erweitern). */
  nenner?: number;
}

export function pruefeZahl(roh: string, erwartung: Zahlerwartung): Bewertung {
  const eingabe = leseEingabe(roh);
  if (!eingabe.ok) return { status: "ungueltig", meldung: eingabe.meldung };

  if (!eingabe.wert.gleich(erwartung.wert)) {
    return { status: "falsch", meldung: MELDUNGEN.falsch };
  }

  const fast = (meldung: string): Bewertung => ({ status: "fast", meldung });
  const { form, geschrieben } = eingabe;

  if (erwartung.nenner !== undefined) {
    if (form !== "bruch" || geschrieben?.nenner !== erwartung.nenner) {
      return fast(MELDUNGEN.andererNenner(erwartung.nenner));
    }
  }

  switch (erwartung.format ?? "beliebig") {
    case "bruch":
      if (form === "dezimal") return fast(MELDUNGEN.alsBruch);
      break;
    case "gekuerzt":
      if (form === "dezimal") return fast(MELDUNGEN.alsGekuerztenBruch);
      if (form === "bruch" && geschrieben && (istKuerzbar(geschrieben.zaehler, geschrieben.nenner) || geschrieben.nenner === 1)) {
        return fast(MELDUNGEN.nichtGekuerzt);
      }
      break;
    case "dezimal":
      if (form === "bruch" || form === "gemischt") return fast(MELDUNGEN.alsDezimal);
      break;
    case "gemischt": {
      const groesserAlsEins = Math.abs(erwartung.wert.zaehler) > erwartung.wert.nenner;
      if (groesserAlsEins && !erwartung.wert.istGanz() && form !== "gemischt") {
        return fast(MELDUNGEN.alsGemischt);
      }
      break;
    }
    case "beliebig":
      break;
  }

  return {
    status: "richtig",
    meldung: MELDUNGEN.richtig,
    ...(eingabe.punktStattKomma ? { hinweis: MELDUNGEN.punktStattKomma } : {}),
  };
}

// ---------------------------------------------------------------------------
// Vergleichen (<, >, =)
// ---------------------------------------------------------------------------

export type Vergleichszeichen = "<" | ">" | "=";

export function vergleichszeichen(a: Bruch, b: Bruch): Vergleichszeichen {
  const v = a.vergleiche(b);
  return v < 0 ? "<" : v > 0 ? ">" : "=";
}

export function pruefeVergleich(gewaehlt: Vergleichszeichen | null, a: Bruch, b: Bruch): Bewertung {
  if (gewaehlt === null) return { status: "ungueltig", meldung: MELDUNGEN.keineAuswahl };
  return gewaehlt === vergleichszeichen(a, b)
    ? { status: "richtig", meldung: MELDUNGEN.richtig }
    : { status: "falsch", meldung: MELDUNGEN.falsch };
}

// ---------------------------------------------------------------------------
// Auswahl (Multiple Choice, eine oder mehrere richtige Antworten)
// ---------------------------------------------------------------------------

export function pruefeAuswahl(gewaehlt: readonly string[], richtig: readonly string[]): Bewertung {
  if (gewaehlt.length === 0) return { status: "ungueltig", meldung: MELDUNGEN.keineAuswahl };
  const soll = new Set(richtig);
  const ist = new Set(gewaehlt);
  const alleRichtig = soll.size === ist.size && [...soll].every((id) => ist.has(id));
  if (alleRichtig) return { status: "richtig", meldung: MELDUNGEN.richtig };
  const nurRichtigeGewaehlt = [...ist].every((id) => soll.has(id));
  if (soll.size > 1 && nurRichtigeGewaehlt) {
    return { status: "falsch", meldung: MELDUNGEN.auswahlTeilweise };
  }
  return { status: "falsch", meldung: MELDUNGEN.falsch };
}

// ---------------------------------------------------------------------------
// Ordnen (Sortieren nach Größe)
// ---------------------------------------------------------------------------

/**
 * Checks if the given values are in the requested order. Equal values
 * (e.g. 1/2 and 2/4) may appear in any order among themselves.
 */
export function pruefeReihenfolge(
  angeordnet: readonly Bruch[],
  anzahlErwartet: number,
  richtung: "aufsteigend" | "absteigend" = "aufsteigend",
): Bewertung {
  if (angeordnet.length !== anzahlErwartet) {
    return { status: "ungueltig", meldung: MELDUNGEN.reihenfolgeUnvollstaendig };
  }
  const faktor = richtung === "aufsteigend" ? 1 : -1;
  for (let i = 1; i < angeordnet.length; i++) {
    if (angeordnet[i - 1].vergleiche(angeordnet[i]) * faktor > 0) {
      return { status: "falsch", meldung: MELDUNGEN.falsch };
    }
  }
  return { status: "richtig", meldung: MELDUNGEN.richtig };
}

// ---------------------------------------------------------------------------
// Zahlenstrahl (Bruch auf dem Zahlenstrahl einzeichnen)
// ---------------------------------------------------------------------------

/**
 * position: where the student placed the point (as number, e.g. 0.74).
 * The point counts as correct if it is closer to the target than
 * `toleranz` (default: a quarter of the smallest scale step).
 */
export function pruefeZahlenstrahl(
  position: number | null,
  ziel: Bruch,
  toleranz: number,
): Bewertung {
  if (position === null || !Number.isFinite(position)) {
    return { status: "ungueltig", meldung: "Setze zuerst einen Punkt auf den Zahlenstrahl." };
  }
  return Math.abs(position - ziel.alsZahl()) <= toleranz
    ? { status: "richtig", meldung: MELDUNGEN.richtig }
    : { status: "falsch", meldung: MELDUNGEN.falsch };
}

// ---------------------------------------------------------------------------
// Markieren im Bruchmodell (z. B. "Markiere 3/4")
// ---------------------------------------------------------------------------

/**
 * Any selection of parts is fine as long as the marked share equals the
 * target: marking 6 of 8 parts is correct for 3/4.
 */
export function pruefeMarkierung(markiert: number, teileGesamt: number, ziel: Bruch): Bewertung {
  if (markiert === 0 && ziel.zaehler !== 0) {
    return { status: "ungueltig", meldung: MELDUNGEN.markierungLeer };
  }
  return Bruch.von(markiert, teileGesamt).gleich(ziel)
    ? { status: "richtig", meldung: MELDUNGEN.richtig }
    : { status: "falsch", meldung: MELDUNGEN.falsch };
}
