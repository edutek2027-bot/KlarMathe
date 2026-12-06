import { describe, expect, it } from "vitest";
import { raster } from "./Bruchmodell";
import { bruchVorlesen } from "./BruchAnzeige";

describe("raster (Rechteck-Modell)", () => {
  it.each([[4, [2, 2]], [6, [2, 3]], [8, [2, 4]], [12, [3, 4]], [9, [3, 3]], [7, [1, 7]], [1, [1, 1]]])("%i Teile → %j", (n, erwartet) => {
    expect(raster(n)).toEqual(erwartet);
  });
});

describe("bruchVorlesen (Bildschirmleser)", () => {
  it("spricht Brüche auf Deutsch", () => {
    expect(bruchVorlesen(3, 4)).toBe("3 Viertel");
    expect(bruchVorlesen(1, 2)).toBe("ein Halb");
    expect(bruchVorlesen(5, 12)).toBe("5 Zwölftel");
    expect(bruchVorlesen(4, 1)).toBe("4");
  });
});
