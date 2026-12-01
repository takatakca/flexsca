import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A function that exists in the repository but is missing from the deployment list never reaches the live site.
describe("backend deployment list", () => {
  const folders = readdirSync("supabase/functions").filter(name => !name.startsWith("_") && statSync(`supabase/functions/${name}`).isDirectory());
  const script = readFileSync("scripts/deploy-backend.sh", "utf8");
  const listed = (script.match(/for flexs_function in ([^;]+);/)?.[1] ?? "").trim().split(/\s+/);
  const config = readFileSync("supabase/config.toml", "utf8");

  it("deploys every function of the repository", () => {
    expect([...listed].sort()).toEqual([...folders].sort());
  });

  it("declares the sign-in rule of every function", () => {
    for (const name of folders) expect(config).toContain(`[functions.${name}]`);
  });
});
