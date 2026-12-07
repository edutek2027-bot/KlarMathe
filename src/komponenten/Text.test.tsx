import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Text, einheitenSchuetzen } from "./Text";

describe("Text", () => {
  it("zeigt Brüche auch innerhalb von fettem Text gestapelt", () => {
    const html = renderToStaticMarkup(<Text>{"Berechne: **[[1/2]] + [[1/4]]**"}</Text>);
    expect(html).toContain("<strong>");
    expect(html).not.toContain("[[");
    expect(html.match(/bruch-z/g)?.length).toBe(2);
  });
  it("Fett und Bruch nebeneinander", () => {
    const html = renderToStaticMarkup(<Text>{"**fett** und [[3/4]]"}</Text>);
    expect(html).toContain("<strong>fett</strong>");
    expect(html).toContain("bruch-z");
  });
  it("stapelt auch Formelbrüche mit Buchstaben", () => {
    const html = renderToStaticMarkup(<Text>{"**A = [[(a + c) · h/2]]** und [[x/5]]"}</Text>);
    expect(html.match(/bruch-z/g)?.length).toBe(2);
    expect(html).toContain('aria-label="(a + c) · h durch 2"');
    expect(html).toContain("<span class=\"bruch-n\">5</span>");
  });
});

describe("Einheiten bleiben bei der Zahl", () => {
  it("setzt ein geschütztes Leerzeichen zwischen Zahl und Einheit", () => {
    expect(einheitenSchuetzen("80 € und 20 % und 5 cm² und 3 m")).toBe("80 € und 20 % und 5 cm² und 3 m");
    expect(einheitenSchuetzen("−5 °C")).toBe("−5 °C");
  });
  it("lässt Wörter in Ruhe", () => {
    expect(einheitenSchuetzen("3 mal 4 und 2 Kinder und 5 minus 2")).toBe("3 mal 4 und 2 Kinder und 5 minus 2");
  });
});
