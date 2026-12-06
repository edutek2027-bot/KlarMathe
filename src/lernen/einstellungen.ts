import type { Einstellungen } from "../inhalt/schema";

// Fallback, if einstellungen.json is missing or broken (shown as error on the start page)
export const STANDARD_EINSTELLUNGEN: Einstellungen = {
  notenschluessel: { "1": 0.89, "2": 0.76, "3": 0.63, "4": 0.5 },
  lernstand: { gefestigtAb: 0.7, sicherAb: 0.85, sicherBrauchtWiederholung: true },
  standardAhsAb: 0.6,
};
