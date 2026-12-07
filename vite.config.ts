import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base: "./" -> relative paths, so the built app works in any subfolder
// of a website (e.g. the Bildungsportal) without server configuration.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tests/**/*.test.ts"],
  },
});
