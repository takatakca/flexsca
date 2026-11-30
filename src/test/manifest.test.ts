import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');
const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));

describe('web manifest (installable app, Microsoft Store package)', () => {
  it('has what a store package needs', () => {
    expect(manifest.name).toContain('FLEXS');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons.some((icon: { sizes: string }) => icon.sizes === '512x512')).toBe(true);
    expect(manifest.screenshots.length).toBeGreaterThanOrEqual(3);
  });

  it('points only at files that exist', () => {
    const files = [...manifest.icons, ...manifest.screenshots, ...manifest.shortcuts.flatMap((s: { icons: unknown[] }) => s.icons)];
    for (const file of files as { src: string }[]) {
      expect(existsSync(join(root, 'public', file.src)), file.src).toBe(true);
    }
  });
});
