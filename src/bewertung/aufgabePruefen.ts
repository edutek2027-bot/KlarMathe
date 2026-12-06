// One entry point to check any task: picks the right check for the task type
// and, for wrong answers, looks for a typical mistake in the Fehlerkatalog.

import type { FehlerEintrag } from "../inhalt/schema";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { ersetzePlatzhalter } from "../aufgaben/platzhalter";
import { erkenneFehler, geschrieben, zahlenstrahlToleranz, type Antwort } from "./fehlerkatalog";
import {
  pruefeAuswahl,
  pruefeMarkierung,
  pruefeReihenfolge,
  pruefeVergleich,
  pruefeZahl,
  pruefeZahlenstrahl,
} from "./pruefen";
import type { Bewertung } from "./typen";

function grundpruefung(a: KonkreteAufgabe, antwort: Antwort): Bewertung {
  if (a.typ !== antwort.typ) throw new Error(`Antwort vom Typ „${antwort.typ}“ passt nicht zur Aufgabe vom Typ „${a.typ}“.`);
  switch (a.typ) {
    case "zahl":
      return pruefeZahl((antwort as Extract<Antwort, { typ: "zahl" }>).text, {
        wert: geschrieben(a.antwort).wert,
        format: a.format,
        nenner: a.nenner === undefined ? undefined : Number(a.nenner),
      });
    case "vergleich":
      return pruefeVergleich(
        (antwort as Extract<Antwort, { typ: "vergleich" }>).zeichen,
        geschrieben(a.links).wert,
        geschrieben(a.rechts).wert,
      );
    case "auswahl":
      return pruefeAuswahl((antwort as Extract<Antwort, { typ: "auswahl" }>).ids, a.richtig);
    case "ordnen": {
      const reihenfolge = (antwort as Extract<Antwort, { typ: "ordnen" }>).reihenfolge;
      const eindeutig = new Set(reihenfolge).size === reihenfolge.length && reihenfolge.every((i) => a.zahlen[i] !== undefined);
      return pruefeReihenfolge(
        eindeutig ? reihenfolge.map((i) => geschrieben(a.zahlen[i]).wert) : [],
        a.zahlen.length,
        a.richtung,
      );
    }
    case "zahlenstrahl":
      return pruefeZahlenstrahl(
        (antwort as Extract<Antwort, { typ: "zahlenstrahl" }>).position,
        geschrieben(a.ziel).wert,
        zahlenstrahlToleranz(a),
      );
    case "markieren":
      return pruefeMarkierung(
        (antwort as Extract<Antwort, { typ: "markieren" }>).markiert,
        Number(a.teile),
        geschrieben(a.ziel).wert,
      );
  }
}

/** "250 cm" is accepted when the unit of the task is cm (the unit is shown next to the field anyway) */
function ohneEinheit(aufgabe: KonkreteAufgabe, antwort: Antwort): Antwort {
  if (aufgabe.typ !== "zahl" || antwort.typ !== "zahl" || !aufgabe.einheit) return antwort;
  const text = antwort.text.trim();
  const einheit = aufgabe.einheit.trim();
  if (text.length > einheit.length && text.toLowerCase().endsWith(einheit.toLowerCase())) {
    return { ...antwort, text: text.slice(0, -einheit.length).trim() };
  }
  return antwort;
}

export function pruefeAufgabe(
  aufgabe: KonkreteAufgabe,
  antwort: Antwort,
  fehlerkatalog: readonly FehlerEintrag[] = [],
): Bewertung {
  antwort = ohneEinheit(aufgabe, antwort);
  const bewertung = grundpruefung(aufgabe, antwort);
  if (bewertung.status !== "falsch") return bewertung;

  const fehler = erkenneFehler(aufgabe, antwort, fehlerkatalog);
  if (!fehler) return bewertung;

  let meldung = fehler.rueckmeldung;
  try {
    meldung = ersetzePlatzhalter(meldung, aufgabe.kontext ?? {});
  } catch {
    // feedback without fitting placeholders is shown as written
  }
  return { ...bewertung, meldung, fehlerId: fehler.id };
}
