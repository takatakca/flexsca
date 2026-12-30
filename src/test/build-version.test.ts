import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { commitSha } from "../../scripts/build-version.mjs";

const sha = "a".repeat(40);
const folders: string[] = [];
function repository(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "flexs-version-"));
  folders.push(root);
  mkdirSync(join(root, ".git/refs/heads"), { recursive: true });
  for (const [file, text] of Object.entries(files)) writeFileSync(join(root, ".git", file), text);
  return root;
}
afterEach(() => { for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true }); });

describe("the commit written to version.json", () => {
  it("takes the host or CI variable first", () => {
    expect(commitSha({ SOURCE_COMMIT: sha }, repository({}))).toBe(sha);
    expect(commitSha({ CF_PAGES_COMMIT_SHA: sha }, repository({}))).toBe(sha);
  });
  it("reads a detached, loose or packed head", () => {
    expect(commitSha({}, repository({ HEAD: sha }))).toBe(sha);
    expect(commitSha({}, repository({ HEAD: "ref: refs/heads/main", "refs/heads/main": sha }))).toBe(sha);
    expect(commitSha({}, repository({ HEAD: "ref: refs/heads/main", "packed-refs": `${sha} refs/heads/main\n` }))).toBe(sha);
  });
  it("says unknown instead of repeating something that is not a commit", () => {
    expect(commitSha({ SOURCE_COMMIT: "HEAD" }, repository({}))).toBe("unknown");
  });
});
