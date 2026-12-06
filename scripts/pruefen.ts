// "npm run pruefen": checks all content files in inhalte/ and prints clear messages.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  leseJson,
  pruefeEinstellungen,
  pruefeLehrplan,
  pruefeLernpaket,
  type Meldung,
  type Pruefergebnis,
} from "../src/inhalt/validieren";
import type { Lehrplan } from "../src/inhalt/schema";

const WURZEL = join(import.meta.dirname, "..");
const INHALTE = join(WURZEL, "inhalte");

const rot = (s: string) => `\x1b[31m${s}\x1b[0m`;
const gelb = (s: string) => `\x1b[33m${s}\x1b[0m`;
const gruen = (s: string) => `\x1b[32m${s}\x1b[0m`;
const fett = (s: string) => `\x1b[1m${s}\x1b[0m`;

function jsonDateien(ordner: string): string[] {
  let dateien: string[] = [];
  for (const name of readdirSync(ordner).sort()) {
    const pfad = join(ordner, name);
    if (statSync(pfad).isDirectory()) dateien = dateien.concat(jsonDateien(pfad));
    else if (name.endsWith(".json")) dateien.push(pfad);
  }
  return dateien;
}

let anzahlFehler = 0;
let anzahlHinweise = 0;

function pruefeDatei<T>(pfad: string, pruefe: (daten: unknown) => Pruefergebnis<T>): T | undefined {
  const name = relative(WURZEL, pfad);
  const gelesen = leseJson(readFileSync(pfad, "utf8"));
  const ergebnis: Pruefergebnis<T> = gelesen.fehler
    ? { fehler: [gelesen.fehler], hinweise: [] }
    : pruefe(gelesen.daten);

  const zeige = (liste: Meldung[], farbe: (s: string) => string, wort: string) => {
    for (const m of liste) console.log(`   ${farbe(wort)} ${m.pfad}\n      ${m.text}`);
  };
  if (ergebnis.fehler.length) {
    console.log(`${rot("✘")} ${fett(name)} – ${ergebnis.fehler.length} Fehler`);
  } else {
    console.log(`${gruen("✔")} ${fett(name)}`);
  }
  zeige(ergebnis.fehler, rot, "Fehler: ");
  zeige(ergebnis.hinweise, gelb, "Hinweis:");
  anzahlFehler += ergebnis.fehler.length;
  anzahlHinweise += ergebnis.hinweise.length;
  return ergebnis.daten;
}

console.log(fett("\nKlarMathe – Inhalte prüfen\n"));

// 1. Lehrplan tables (all files are merged)
const lehrplaene = jsonDateien(join(INHALTE, "lehrplan"))
  .map((p) => pruefeDatei(p, pruefeLehrplan))
  .filter((l): l is Lehrplan => !!l);
const lehrplan: Lehrplan | undefined = lehrplaene.length
  ? { ...lehrplaene[0], kompetenzen: lehrplaene.flatMap((l) => l.kompetenzen) }
  : undefined;

// 2. settings
pruefeDatei(join(INHALTE, "einstellungen.json"), pruefeEinstellungen);

// 3. learning packages
const pakete = jsonDateien(join(INHALTE, "lernpakete"));
const ids = new Map<string, string>();
for (const p of pakete) {
  const lp = pruefeDatei(p, (d) => pruefeLernpaket(d, lehrplan));
  if (lp) {
    if (ids.has(lp.id)) {
      console.log(`   ${rot("Fehler: ")} id\n      Die ID „${lp.id}“ wird auch in ${ids.get(lp.id)} verwendet.`);
      anzahlFehler++;
    }
    ids.set(lp.id, relative(WURZEL, p));
  }
}
if (pakete.length === 0) console.log(gelb("   (Noch keine Lernpakete in inhalte/lernpakete/)"));

console.log("");
if (anzahlFehler) {
  console.log(rot(fett(`${anzahlFehler} Fehler gefunden. Bitte korrigieren – sonst kann die App die Datei nicht verwenden.`)));
} else {
  console.log(gruen(fett("Alles in Ordnung: keine Fehler.")));
}
if (anzahlHinweise) console.log(gelb(`${anzahlHinweise} Hinweis(e) – keine Fehler, aber bitte bei Gelegenheit erledigen.`));
console.log("");
process.exit(anzahlFehler ? 1 : 0);
