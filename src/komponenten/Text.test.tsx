import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Text } from "./Text";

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
});
