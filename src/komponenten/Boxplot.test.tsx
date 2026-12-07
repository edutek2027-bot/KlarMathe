import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Boxplot, boxplotBeschreibung } from "./Boxplot";
import { Diagramm, anteilText, diagrammBeschreibung } from "./Diagramm";

describe("Boxplot", () => {
  const b = { art: "boxplot" as const, von: 0, bis: 20, schritt: 2, reihen: [{ werte: [2, 5, 7.5, 11, 18] as [number, number, number, number, number] }], achse: "Zeit in min" };
  it("beschreibt alle fünf Kennwerte für Screenreader", () => {
    expect(boxplotBeschreibung(b)).toBe("Boxplot (Zeit in min) – Minimum 2, unteres Quartil 5, Median 7,5, oberes Quartil 11, Maximum 18");
  });
  it("zeichnet Kasten, Median und Achse", () => {
    const html = renderToStaticMarkup(<Boxplot {...b} />);
    expect(html).toContain("box-kasten");
    expect(html).toContain("box-median");
    expect(html.match(/<text[^>]*>(\d+)<\/text>/g)?.length).toBe(11);
  });
  it("mehrere Boxplots mit Namen", () => {
    const html = renderToStaticMarkup(<Boxplot {...b} reihen={[{ name: "4a", werte: [1, 2, 3, 4, 5] }, { name: "4b", werte: [2, 3, 4, 5, 6] }]} />);
    expect(html.match(/box-kasten/g)?.length).toBe(2);
    expect(html).toContain(">4b<");
  });
});

describe("Kreisdiagramm", () => {
  const d = { art: "diagramm" as const, form: "kreis" as const, kategorien: [{ name: "Bus", wert: 9 }, { name: "Rad", wert: 6 }, { name: "zu Fuß", wert: 3 }, { name: "Auto", wert: 6 }], werteZeigen: true };
  it("rechnet Anteile in Prozent", () => {
    expect(anteilText(9, 24)).toBe("37,5 %");
    expect(anteilText(6, 24)).toBe("25 %");
    expect(diagrammBeschreibung(d)).toBe("Kreisdiagramm: Bus 37,5 %, Rad 25 %, zu Fuß 12,5 %, Auto 25 %");
  });
  it("zeichnet einen Sektor pro Kategorie und eine Legende", () => {
    const html = renderToStaticMarkup(<Diagramm {...d} />);
    expect(html.match(/diag-sektor"/g)?.length).toBe(4);
    expect(html).toContain("Rad (25 %)");
  });
});
