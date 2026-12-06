// Shared types for checking answers.
//
// Every check returns a "Bewertung". Later an AI-based checker (e.g. for
// "Begründen" tasks) can implement the same "Bewerter" interface, so the rest
// of the app does not need to change.

/**
 * richtig    – correct
 * fast       – value is right, but the form is not yet as asked (e.g. not reduced)
 * falsch     – wrong
 * ungueltig  – could not be read (does not count as an attempt)
 */
export type Bewertungsstatus = "richtig" | "fast" | "falsch" | "ungueltig";

export interface Bewertung {
  status: Bewertungsstatus;
  /** Short feedback for the student (German). Never reveals the solution. */
  meldung: string;
  /** Optional extra tip, e.g. about the Austrian decimal comma. */
  hinweis?: string;
  /** Id of a matched entry in the Fehlerkatalog (added in a later step). */
  fehlerId?: string;
}

export interface Bewerter<Antwort, Erwartung> {
  bewerte(antwort: Antwort, erwartung: Erwartung): Bewertung | Promise<Bewertung>;
}
