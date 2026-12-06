// The learning progress of one unit, saved only on this device (localStorage).
// No server, no login, no personal data – just answers and dates (DSGVO).

import { z } from "zod";
import { NIVEAUS, type Lernpaket } from "../inhalt/schema";
import { neuerSeed } from "../aufgaben/zufall";

/** task lists of a unit, in the order the student works through them */
export const LISTEN = ["vorwissen", "grundlagen", "standard", "standardAHS", "hausuebung", "test"] as const;
export type Liste = (typeof LISTEN)[number];

/** all screens of the student flow, in order */
export const PHASEN = [
  "vorwissen",
  "erklaerung",
  "beispiele",
  "grundlagen",
  "standard",
  "standardAHS",
  "hausuebung",
  "test",
  "ergebnis",
] as const;
export type Phase = (typeof PHASEN)[number];

export const LERNSTAENDE = ["begonnen", "gefestigt", "sicher"] as const;
export type Lernstand = (typeof LERNSTAENDE)[number];

export const LEISTUNGSNIVEAUS = ["nochNichtErreicht", "grundlagen", "standard", "standardAHS"] as const;
export type Leistungsniveau = (typeof LEISTUNGSNIVEAUS)[number];

const protokoll = z.object({
  /** id of the concrete task (generated tasks: template id + seed) */
  id: z.string(),
  niveau: z.enum(NIVEAUS).optional(),
  richtig: z.boolean(),
  versuche: z.number().int().min(0),
  hilfen: z.number().int().min(0),
  loesungsweg: z.boolean(),
});
export type Protokoll = z.infer<typeof protokoll>;

const testergebnis = z.object({
  datum: z.string(),
  seed: z.number().int(),
  protokolle: z.array(protokoll),
  richtig: z.number().int().min(0),
  gesamt: z.number().int().min(1),
  anteil: z.number().min(0).max(1),
  note: z.number().int().min(1).max(5),
  niveau: z.enum(LEISTUNGSNIVEAUS),
});
export type Testergebnis = z.infer<typeof testergebnis>;

const seed = z.number().int().min(0).max(2 ** 32 - 1);
const listenObjekt = <T extends z.ZodType>(wert: T) =>
  z.object(Object.fromEntries(LISTEN.map((l) => [l, wert])) as Record<Liste, T>);

export const fortschrittSchema = z.object({
  version: z.literal(1),
  paketId: z.string(),
  paketVersion: z.number().int(),
  begonnen: z.string(),
  geaendert: z.string(),
  phase: z.enum(PHASEN),
  /** furthest screen reached so far (earlier screens can be opened again) */
  weitestePhase: z.enum(PHASEN),
  /** one seed per list: same seed = same generated tasks after reloading */
  seeds: listenObjekt(seed),
  ergebnisse: listenObjekt(z.array(protokoll)),
  tests: z.array(testergebnis),
  /** best status reached so far – it never goes down */
  lernstand: z.enum(LERNSTAENDE),
  /** for step 8: a later repetition was solved */
  wiederholungBestanden: z.boolean(),
});
export type Fortschritt = z.infer<typeof fortschrittSchema>;

export function neuerFortschritt(paket: Lernpaket, jetzt = new Date(), seedQuelle: () => number = neuerSeed): Fortschritt {
  const zeit = jetzt.toISOString();
  return {
    version: 1,
    paketId: paket.id,
    paketVersion: paket.version,
    begonnen: zeit,
    geaendert: zeit,
    phase: "vorwissen",
    weitestePhase: "vorwissen",
    seeds: Object.fromEntries(LISTEN.map((l) => [l, seedQuelle()])) as Record<Liste, number>,
    ergebnisse: Object.fromEntries(LISTEN.map((l) => [l, []])) as unknown as Record<Liste, Protokoll[]>,
    tests: [],
    lernstand: "begonnen",
    wiederholungBestanden: false,
  };
}

export function phasenIndex(p: Phase): number {
  return PHASEN.indexOf(p);
}

/** go to a screen; remembers the furthest screen reached */
export function zuPhase(f: Fortschritt, phase: Phase): Fortschritt {
  const weiteste = phasenIndex(phase) > phasenIndex(f.weitestePhase) ? phase : f.weitestePhase;
  return { ...f, phase, weitestePhase: weiteste };
}

export function naechstePhase(p: Phase): Phase {
  return PHASEN[Math.min(PHASEN.length - 1, phasenIndex(p) + 1)];
}

// ---------------------------------------------------------------------------
// Speichern im Browser
// ---------------------------------------------------------------------------

export interface Ablage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function standardAblage(): Ablage | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined; // e.g. storage blocked by the browser
  }
}

export const schluessel = (paketId: string) => `klarmathe.v1.einheit.${paketId}`;

/**
 * Loads saved progress. Returns undefined if nothing (usable) is saved.
 * If the content file got a new version, the screens start again from the
 * beginning, but test results and the reached status are kept.
 */
export function ladeFortschritt(paket: Lernpaket, ablage = standardAblage()): Fortschritt | undefined {
  try {
    const roh = ablage?.getItem(schluessel(paket.id));
    if (!roh) return undefined;
    const e = fortschrittSchema.safeParse(JSON.parse(roh));
    if (!e.success || e.data.paketId !== paket.id) return undefined;
    if (e.data.paketVersion !== paket.version) {
      const neu = neuerFortschritt(paket);
      return { ...neu, begonnen: e.data.begonnen, tests: e.data.tests, lernstand: e.data.lernstand, wiederholungBestanden: e.data.wiederholungBestanden };
    }
    return e.data;
  } catch {
    return undefined;
  }
}

export function speichereFortschritt(f: Fortschritt, ablage = standardAblage()): boolean {
  try {
    if (!ablage) return false;
    ablage.setItem(schluessel(f.paketId), JSON.stringify({ ...f, geaendert: new Date().toISOString() }));
    return true;
  } catch {
    return false; // storage full or blocked – the app still works, it just forgets
  }
}

export function loescheFortschritt(paketId: string, ablage = standardAblage()): void {
  try {
    ablage?.removeItem(schluessel(paketId));
  } catch {
    /* nothing to do */
  }
}
