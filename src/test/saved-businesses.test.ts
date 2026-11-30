import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_SAVED, clearSaved, isSaved, onSavedChange, readSaved, toggleSaved } from '@/lib/saved-businesses';

const business = (n: number) => ({ slug: `b-${n}`, name: `Business ${n}`, city: 'Laval', trade: 'Plumbing' });

describe('saved businesses (kept on the device)', () => {
  beforeEach(() => localStorage.clear());

  it('saves, lists newest first and removes on a second press', () => {
    expect(toggleSaved(business(1))).toBe(true);
    expect(toggleSaved(business(2))).toBe(true);
    expect(readSaved().map(item => item.slug)).toEqual(['b-2', 'b-1']);
    expect(toggleSaved(business(1))).toBe(false);
    expect(isSaved('b-1')).toBe(false);
    expect(isSaved('b-2')).toBe(true);
  });

  it('keeps at most the allowed number', () => {
    for (let n = 0; n < MAX_SAVED + 5; n += 1) toggleSaved(business(n));
    expect(readSaved()).toHaveLength(MAX_SAVED);
  });

  it('survives damaged storage', () => {
    localStorage.setItem('flexs.saved-businesses', '{not json');
    expect(readSaved()).toEqual([]);
    localStorage.setItem('flexs.saved-businesses', JSON.stringify([{ slug: 5 }, null, business(3)]));
    expect(readSaved().map(item => item.slug)).toEqual(['b-3']);
  });

  it('tells listeners about every change and stores no contact detail', () => {
    const heard = vi.fn();
    const stop = onSavedChange(heard);
    toggleSaved(business(1)); clearSaved(); stop(); toggleSaved(business(2));
    expect(heard).toHaveBeenCalledTimes(2);
    expect(Object.keys(readSaved()[0]).sort()).toEqual(['city', 'name', 'savedAt', 'slug', 'trade']);
  });
});
