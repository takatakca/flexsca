import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The hosting build copies only what .dockerignore lets through. A script the Dockerfile runs, or a file that
// script imports, that is left out makes the build fail and the site stops updating (happened on 2026-11-30).
describe("files the hosting build needs", () => {
  const ignore = readFileSync(".dockerignore", "utf8").split("\n").map(line => line.trim()).filter(Boolean);
  const allowed = new Set(ignore.filter(line => line.startsWith("!")).map(line => line.slice(1)));
  const scriptsAreFiltered = ignore.includes("scripts/*");
  const reachesTheBuild = (file: string) => !file.startsWith("scripts/") || !scriptsAreFiltered || allowed.has(file);

  it("includes every script the Dockerfile and the Vite configuration run, and what those import", () => {
    const wanted = new Set<string>();
    for (const match of readFileSync("Dockerfile", "utf8").matchAll(/node (scripts\/[\w.-]+)/g)) wanted.add(match[1]);
    for (const match of readFileSync("vite.config.ts", "utf8").matchAll(/["']\.\/(scripts\/[\w.-]+)["']/g)) wanted.add(match[1]);
    expect(wanted.size).toBeGreaterThanOrEqual(3);
    for (const file of [...wanted]) for (const match of readFileSync(file, "utf8").matchAll(/from ['"]\.\/([\w.-]+)['"]/g)) wanted.add(`scripts/${match[1]}`);
    for (const file of wanted) expect(reachesTheBuild(file), `${file} is left out by .dockerignore`).toBe(true);
  });
  it("includes the recorded page titles the build reads", () => {
    expect(ignore).not.toContain("deploy");
    expect(ignore).not.toContain("deploy/*");
  });
});
