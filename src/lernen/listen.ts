// Builds the concrete task lists of a unit (templates get their numbers here).

import { loeseListe, type KonkreteAufgabe } from "../aufgaben/erzeugen";
import type { Lernpaket } from "../inhalt/schema";
import type { Liste } from "./fortschritt";

export type Aufgabenlisten = Record<Liste, KonkreteAufgabe[]>;

export function erzeugeListen(paket: Lernpaket, seeds: Record<Liste, number>): Aufgabenlisten {
  const vorlagen = new Map(paket.vorlagen.map((v) => [v.id, v]));
  const mitNiveau = (liste: KonkreteAufgabe[], niveau: "grundlagen" | "standard" | "standardAHS") =>
    liste.map((a) => (a.niveau ? a : { ...a, niveau }));
  return {
    vorwissen: paket.vorwissenCheck.aufgaben,
    grundlagen: mitNiveau(loeseListe(paket.ueben.grundlagen, vorlagen, seeds.grundlagen), "grundlagen"),
    standard: mitNiveau(loeseListe(paket.ueben.standard, vorlagen, seeds.standard), "standard"),
    standardAHS: mitNiveau(loeseListe(paket.ueben.standardAHS, vorlagen, seeds.standardAHS), "standardAHS"),
    hausuebung: loeseListe(paket.hausuebung.aufgaben, vorlagen, seeds.hausuebung),
    test: loeseListe(paket.lernzielkontrolle.aufgaben, vorlagen, seeds.test),
  };
}
