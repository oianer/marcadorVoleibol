import { describe, expect, it } from 'vitest';
import { APP_NAME } from './app-info';

describe('app-info', () => {
  it('expone el nombre de la aplicación', () => {
    expect(APP_NAME).toBe('VolleyScore Studio');
  });
});
