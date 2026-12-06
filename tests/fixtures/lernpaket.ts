// A small but complete and valid Lernpaket, used as a starting point in tests.
// Each test changes one detail and checks that the validator reports it.

const hilfen = ["Erster Tipp.", "Zweiter Tipp."];

function zahl(id: string, antwort: string, extra: Record<string, unknown> = {}) {
  return { id, typ: "zahl", frage: `Frage ${id}`, hilfen, loesungsweg: "So geht es.", antwort, ...extra };
}

export function gueltigesLernpaket(): Record<string, any> {
  return {
    id: "test-paket",
    titel: "Testpaket",
    status: "zu prüfen (Lehrkraft)",
    version: 1,
    kurzbeschreibung: "Nur für Tests.",
    lehrplanBezug: {
      klasse: 1,
      kompetenzbereich: "Zahlen und Maße",
      kompetenzen: ["MS1-ZM-04"],
      handlungsbereiche: ["Darstellen und Interpretieren"],
    },
    vorwissenCheck: {
      einleitung: "Kurzer Check.",
      aufgaben: [zahl("vw-1", "2"), zahl("vw-2", "3"), zahl("vw-3", "4")],
      bestehensgrenze: 0.6,
      beiNichtBestehen: { text: "Wiederhole zuerst.", empfehlung: ["MS1-ZM-03"] },
    },
    erklaerung: {
      einleitung: "Darum geht es.",
      abschnitte: [{ titel: "Was ist ein Bruch?", text: "Ein Bruch ist ein Teil.", bilder: [{ art: "kreis", teile: 4, gefaerbt: 3 }] }],
    },
    musterbeispiele: [
      { titel: "Beispiel 1", aufgabe: "Was ist 1/2?", schritte: [{ schritt: "Teilen", begruendung: "Weil." }], ergebnis: "1/2" },
      { titel: "Beispiel 2", aufgabe: "Was ist 1/4?", schritte: [{ schritt: "Teilen", begruendung: "Weil." }], ergebnis: "1/4" },
    ],
    ueben: {
      grundlagen: [
        zahl("g-1", "1/2"),
        { id: "g-2", typ: "markieren", frage: "Markiere 3/4.", hilfen, loesungsweg: "x", ziel: "3/4", modell: "kreis", teile: 8 },
      ],
      standard: [
        { id: "s-1", typ: "vergleich", frage: "Vergleiche.", hilfen, loesungsweg: "x", links: "2/3", rechts: "3/4", fehler: ["nur-nenner"] },
        { vorlage: "vergleich-zufall", anzahl: 3 },
      ],
      standardAHS: [
        { id: "a-1", typ: "ordnen", frage: "Ordne.", hilfen, loesungsweg: "x", zahlen: ["1/2", "1/3", "3/4"] },
        {
          id: "a-2", typ: "auswahl", frage: "Welche?", hilfen, loesungsweg: "x",
          optionen: [{ id: "a", text: "1/2" }, { id: "b", text: "2/4" }, { id: "c", text: "1/3" }],
          richtig: ["a", "b"], mehrfach: true,
        },
        { id: "a-3", typ: "zahlenstrahl", frage: "Wo liegt 3/4?", hilfen, loesungsweg: "x", ziel: "3/4", einteilung: 4 },
      ],
    },
    vorlagen: [
      {
        id: "vergleich-zufall",
        parameter: {
          a: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
          b: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
        },
        bedingungen: [{ art: "verschiedenerNenner", parameter: ["a", "b"] }],
        aufgabe: {
          id: "vergleich-zufall-aufgabe", typ: "vergleich", frage: "Vergleiche {a} und {b}.",
          hilfen: ["Schau auf die Nenner {a.n} und {b.n}.", "Mach die Nenner gleich."],
          loesungsweg: "Erweitere beide Brüche.", links: "{a}", rechts: "{b}",
        },
      },
    ],
    fehlerkatalog: [
      { id: "nur-nenner", beschreibung: "Nur Nenner verglichen.", erkennung: { art: "vergleichNachNenner" }, rueckmeldung: "Du hast nur die Nenner verglichen." },
    ],
    hausuebung: {
      einleitung: "Deine Hausübung.",
      aufgaben: [zahl("h-1", "1/2"), zahl("h-2", "3/4", { textaufgabe: true }), { vorlage: "vergleich-zufall" }],
    },
    wiederholung: { abstaendeTage: [1, 3, 7], aufgaben: [zahl("w-1", "1/2"), zahl("w-2", "1/4")] },
    lernzielkontrolle: {
      einleitung: "Zeig, was du kannst.",
      aufgaben: [
        ...["1/2", "1/3", "1/4", "2/3", "3/4", "1/5", "2/5"].map((w, i) =>
          zahl(`t-${i + 1}`, w, { niveau: i < 3 ? "grundlagen" : i < 5 ? "standard" : "standardAHS" }),
        ),
        { vorlage: "vergleich-zufall", niveau: "standard" },
      ],
    },
  };
}
