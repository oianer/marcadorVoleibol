import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_VERSION, formatBuildDate, versionLabel } from './app-info';

describe('app-info', () => {
  it('expone el nombre de la aplicación', () => {
    expect(APP_NAME).toBe('VolleyScore');
  });

  it('toma la versión de __version__ en Python', () => {
    const code = readFileSync(
      new URL('../../../renderer/src/volleyscore_renderer/__init__.py', import.meta.url),
      'utf-8',
    );
    expect(APP_VERSION).toBe(/__version__ = "([^"]+)"/.exec(code)?.[1]);
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('escribe la fecha de la versión en español', () => {
    expect(formatBuildDate('2026-12-09')).toBe('9 dic 2026');
    expect(formatBuildDate('2027-01-31')).toBe('31 ene 2027');
    expect(formatBuildDate('ayer')).toBe('ayer');
    expect(formatBuildDate('2026-13-01')).toBe('2026-13-01');
  });

  it('compone la etiqueta', () => {
    expect(versionLabel('1.0.0', '2026-12-09')).toBe('VolleyScore 1.0.0 · 9 dic 2026');
    expect(versionLabel('1.0.0', null)).toBe('VolleyScore 1.0.0 · desarrollo');
    expect(versionLabel('1.0.0', undefined)).toBe('VolleyScore 1.0.0');
  });
});
