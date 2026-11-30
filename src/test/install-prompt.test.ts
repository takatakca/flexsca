import { describe, expect, it, vi } from 'vitest';
import { askToInstall, canInstall, onInstallChange, watchInstallPrompt } from '@/lib/install-prompt';

describe('install offer', () => {
  it('keeps the browser offer, uses it once and reports the answer', async () => {
    watchInstallPrompt();
    const heard = vi.fn(); const stop = onInstallChange(heard);
    expect(canInstall()).toBe(false);
    expect(await askToInstall()).toBe(false);

    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn().mockResolvedValue(undefined), userChoice: Promise.resolve({ outcome: 'accepted' as const }) });
    window.dispatchEvent(offer);
    expect(offer.defaultPrevented).toBe(true);
    expect(canInstall()).toBe(true);
    expect(await askToInstall()).toBe(true);
    expect(offer.prompt).toHaveBeenCalledTimes(1);
    expect(canInstall()).toBe(false);
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
  });

  it('withdraws the offer once the app is installed', () => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'dismissed' as const }) }));
    expect(canInstall()).toBe(true);
    window.dispatchEvent(new Event('appinstalled'));
    expect(canInstall()).toBe(false);
  });
});
