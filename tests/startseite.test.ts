// Start page: units of a class, grouped by Kompetenzbereich in Lehrplan order.
import { expect, it } from "vitest";
import { nachBereich } from "../src/komponenten/KlassenWahl";
import { inhalte } from "../src/inhalt/laden";

it("1. Klasse: alle Einheiten in Bereiche gruppiert, keine doppelt", () => {
  const gruppen = nachBereich(inhalte.lernpakete, 1);
  const alle = gruppen.flatMap(([, l]) => l.map((p) => p.id));
  expect(new Set(alle).size).toBe(alle.length);
  expect(alle.length).toBe(inhalte.lernpakete.filter((p) => p.lehrplanBezug.klasse === 1).length);
  expect(gruppen.map(([b]) => b)).toContain("Figuren und Körper");
  for (const [b, l] of gruppen) for (const p of l) expect(p.lehrplanBezug.kompetenzbereich).toBe(b);
});

it("Klassen ohne Einheiten ergeben eine leere Liste", () => {
  expect(nachBereich(inhalte.lernpakete, 4)).toEqual([]);
});
