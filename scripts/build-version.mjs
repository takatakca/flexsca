// Writes dist/version.json so anyone can check which commit the public site is serving.
// The commit comes from the host or CI variables, else from the .git folder; "unknown" when neither says.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SHA = /^[0-9a-f]{40}$/;

export function commitSha(env = process.env, root = process.cwd()) {
  for (const name of ['SOURCE_COMMIT', 'CF_PAGES_COMMIT_SHA', 'GITHUB_SHA']) {
    const value = env[name]?.trim().toLowerCase();
    if (value && SHA.test(value)) return value;
  }
  const read = file => { const path = join(root, '.git', file); return existsSync(path) ? readFileSync(path, 'utf8').trim() : ''; };
  const head = read('HEAD');
  if (SHA.test(head)) return head;
  const ref = /^ref: (refs\/[\w./-]+)$/.exec(head)?.[1];
  if (!ref) return 'unknown';
  const loose = read(ref);
  if (SHA.test(loose)) return loose;
  const packed = read('packed-refs').split('\n').find(line => line.endsWith(` ${ref}`))?.split(' ')[0];
  return packed && SHA.test(packed) ? packed : 'unknown';
}

export function versionFile() {
  return {
    name: 'flexs-version',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ commit: commitSha() })}\n` });
    },
  };
}
