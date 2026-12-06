// Loads all content files at build time. A new file in inhalte/lernpakete/
// is found automatically – no code change needed.
import type { Einstellungen, Lehrplan, Lernpaket } from "./schema";
import { pruefeEinstellungen, pruefeLehrplan, pruefeLernpaket, type Meldung } from "./validieren";

const lehrplanDateien = import.meta.glob<unknown>("/inhalte/lehrplan/*.json", { eager: true, import: "default" });
const paketDateien = import.meta.glob<unknown>("/inhalte/lernpakete/**/*.json", { eager: true, import: "default" });
const einstellungenDatei = import.meta.glob<unknown>("/inhalte/einstellungen.json", { eager: true, import: "default" });

export interface Inhaltsfehler {
  datei: string;
  meldungen: Meldung[];
}

export interface Inhalte {
  lehrplan: Lehrplan | undefined;
  einstellungen: Einstellungen | undefined;
  lernpakete: Lernpaket[];
  /** files that could not be used – shown on the start page for authors */
  fehler: Inhaltsfehler[];
}

function ladeAlles(): Inhalte {
  const fehler: Inhaltsfehler[] = [];

  const lehrplaene = Object.entries(lehrplanDateien).flatMap(([datei, daten]) => {
    const e = pruefeLehrplan(daten);
    if (e.fehler.length) fehler.push({ datei, meldungen: e.fehler });
    return e.daten ? [e.daten] : [];
  });
  const lehrplan = lehrplaene.length
    ? { ...lehrplaene[0], kompetenzen: lehrplaene.flatMap((l) => l.kompetenzen) }
    : undefined;

  let einstellungen: Einstellungen | undefined;
  for (const [datei, daten] of Object.entries(einstellungenDatei)) {
    const e = pruefeEinstellungen(daten);
    if (e.fehler.length) fehler.push({ datei, meldungen: e.fehler });
    einstellungen = e.daten;
  }

  const lernpakete = Object.entries(paketDateien).flatMap(([datei, daten]) => {
    const e = pruefeLernpaket(daten, lehrplan);
    if (e.fehler.length) fehler.push({ datei, meldungen: e.fehler });
    return e.daten ? [e.daten] : [];
  });
  // order of the Lehrplan table (first competence of each unit); unknown codes at the end, then by title
  const reihenfolge = new Map(lehrplan?.kompetenzen.map((k, i) => [k.code, i]) ?? []);
  const platz = (p: Lernpaket) => reihenfolge.get(p.lehrplanBezug.kompetenzen[0]) ?? Number.MAX_SAFE_INTEGER;
  lernpakete.sort(
    (a, b) => a.lehrplanBezug.klasse - b.lehrplanBezug.klasse || platz(a) - platz(b) || a.titel.localeCompare(b.titel, "de"),
  );

  return { lehrplan, einstellungen, lernpakete, fehler };
}

export const inhalte: Inhalte = ladeAlles();
