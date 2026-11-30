import { describe, expect, it } from 'vitest';
import { cityVariants, matchCities, uniqueTowns } from '@/lib/location';

const towns = ['Montréal', 'Montréal-Est', 'Trois-Rivières', 'Laval', 'Saint-Jérôme'];

describe('town names in the directory search', () => {
  it('finds every stored spelling whatever the accents, case or hyphens typed', () => {
    expect(cityVariants([...towns, 'Montreal'], 'montreal')).toEqual(['Montréal', 'Montreal']);
    expect(cityVariants(towns, 'TROIS RIVIERES')).toEqual(['Trois-Rivières']);
    expect(cityVariants(towns, ' saint jerome ')).toEqual(['Saint-Jérôme']);
  });

  it('leaves unknown or partial text as typed', () => {
    expect(cityVariants(towns, 'Mont')).toEqual(['Mont']);
    expect(cityVariants(towns, 'Gotham')).toEqual(['Gotham']);
    expect(cityVariants([], 'montreal')).toEqual(['montreal']);
  });

  it('suggests each town once, in its accented capitalised spelling', () => {
    expect(uniqueTowns(['Montreal', 'Montréal', 'sherbrooke', 'Sherbrooke', 'Laval'])).toEqual(['Montréal', 'Sherbrooke', 'Laval']);
  });

  it('suggests towns while typing, without accents', () => {
    expect(matchCities(towns, 'montr', 8)).toEqual(['Montréal', 'Montréal-Est']);
    expect(matchCities(towns, 'rivieres', 8)).toEqual(['Trois-Rivières']);
  });
});
