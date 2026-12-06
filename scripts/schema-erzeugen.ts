// "npm run schema": writes JSON Schema files to schema/. Editors like VS Code
// use them for auto-completion and red underlines while editing content.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { einstellungen, lehrplan, lernpaket } from "../src/inhalt/schema";

const ZIEL = join(import.meta.dirname, "..", "schema");
const schemata = { lernpaket, lehrplan, einstellungen };

for (const [name, schema] of Object.entries(schemata)) {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  writeFileSync(join(ZIEL, `${name}.schema.json`), JSON.stringify(json, null, 2) + "\n");
  console.log(`schema/${name}.schema.json geschrieben`);
}
